"use strict";
const {app,BrowserWindow,ipcMain,dialog,shell} = require("electron");
const path=require("node:path"), fs=require("node:fs/promises"), os=require("node:os");
const {execFile}=require("node:child_process");
const {promisify}=require("node:util");
const exec=promisify(execFile);
const {localEndpoint}=require("./validation.cjs");
const {safePath,listFiles,validateFiles,applyFiles}=require("./workspace.cjs");
let win, root=null;
const extraPaths=[path.join(os.homedir(),"platform-tools"),path.join(os.homedir(),"android-tools/sdk/platform-tools"),
  "/opt/homebrew/bin","/usr/local/bin"];
const env={...process.env,PATH:[process.env.PATH,...extraPaths].filter(Boolean).join(path.delimiter)};
async function command(bin,args,cwd=root,timeout=600000) {
  try {
    const r=await exec(bin,args,{cwd:cwd||undefined,env,timeout,maxBuffer:2*1024*1024,windowsHide:true});
    return {code:0,output:(r.stdout+"\n"+r.stderr).slice(-100000)};
  } catch(e) { return {code:typeof e.code==="number"?e.code:1,output:String(e.stdout||"")+"\n"+String(e.stderr||e.message)}; }
}
function createWindow() {
  win=new BrowserWindow({width:1100,height:840,minWidth:400,minHeight:500,
    webPreferences:{preload:path.join(__dirname,"preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.on("will-navigate",(e,url)=>{
    e.preventDefault();
    if (url==="https://paypal.me/piyushjaiswal") shell.openExternal(url);
  });
  win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  win.loadFile(path.join(__dirname,"../shared/index.html"));
}
function requireRoot() { if (!root) throw new Error("Choose a workspace folder first."); }
async function confirm(message,detail) {
  const r=await dialog.showMessageBox(win,{type:"warning",buttons:["Cancel","Continue"],defaultId:0,cancelId:0,message,detail});
  if (r.response!==1) throw new Error("Cancelled.");
}
async function exists(name) { try { await fs.access(path.join(root,name)); return true; } catch { return false; } }
async function checkCommand(action) {
  requireRoot();
  await confirm("Run project " + action + "?", "This executes code in " + root + " using the project's build tools.");
  if (await exists(process.platform==="win32"?"gradlew.bat":"gradlew"))
    return process.platform==="win32" ? command("cmd.exe",["/d","/c","gradlew.bat",action==="test"?"test":"assembleDebug"])
      : command("./gradlew",[action==="test"?"test":"assembleDebug"]);
  if (await exists("package.json")) {
    const pkg=JSON.parse(await fs.readFile(path.join(root,"package.json"),"utf8"));
    if (!pkg.scripts?.[action]) throw new Error("No " + action + " script in package.json.");
    return process.platform==="win32" ? command("cmd.exe",["/d","/c","npm.cmd","run",action])
      : command("npm",["run",action]);
  }
  if (await exists("Package.swift")) return command("swift",[action]);
  const files=await fs.readdir(root);
  const project=files.find(x=>x.endsWith(".xcworkspace")||x.endsWith(".xcodeproj"));
  if (project && process.platform==="darwin") {
    const flag=project.endsWith(".xcworkspace")?"-workspace":"-project";
    const listing=await command("xcodebuild",[flag,project,"-list","-json"]);
    if (listing.code) return listing;
    const parsed=JSON.parse(listing.output.trim());
    const scheme=(parsed.workspace?.schemes||parsed.project?.schemes||[])[0];
    if (!scheme || scheme.startsWith("-")) throw new Error("No Xcode scheme found.");
    return command("xcodebuild",[flag,project,"-scheme",scheme,action,"CODE_SIGNING_ALLOWED=NO"]);
  }
  throw new Error("No supported build configuration at the workspace root.");
}
async function propose(p) {
  requireRoot();
  const endpoint=localEndpoint(p.endpoint);
  const model=String(p.model||"");
  if (!model || /cloud/i.test(model)) throw new Error("Choose an installed local model.");
  const files=await listFiles(root);
  let context="";
  if (p.contextFile) {
    const file=await safePath(root,String(p.contextFile));
    const stat=await fs.stat(file);
    if (!stat.isFile() || stat.size>60000) throw new Error("Choose a text file smaller than 60 KB.");
    context=await fs.readFile(file,"utf8");
  }
  const prompt="You are a careful software developer. Return JSON only: {summary:string,files:[{path:string,content:string}]}. "+
    "Each content is the complete proposed file. At most 20 files. Use relative paths. Never include credentials, hidden files or commands. "+
    "Selected file context: "+String(p.contextFile||"")+"\n"+context+"\nWorkspace file names: "+JSON.stringify(files)+"\nDocumentation excerpt: "+String(p.documentationText||"").slice(0,30000)+
    "\nRequest: "+String(p.prompt).slice(0,8000);
  endpoint.pathname="/api/generate";
  const response=await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(180000),
    headers:{"content-type":"application/json"},body:JSON.stringify({model,prompt,stream:false,format:"json"})});
  if (!response.ok) throw new Error("Local AI returned HTTP " + response.status);
  const data=await response.json(), result=JSON.parse(data.response);
  validateFiles(result.files);
  return result;
}
async function research(input) {
  const url=new URL(input);
  const hosts=new Set(["developer.android.com","developer.apple.com","learn.microsoft.com","docs.python.org",
    "nodejs.org","docs.gradle.org","kotlinlang.org","swift.org","docs.github.com","developer.mozilla.org"]);
  if (url.protocol!=="https:" || !hosts.has(url.hostname) || url.username || url.password || url.port)
    throw new Error("Use an HTTPS URL from a supported official documentation site.");
  const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(20000)});
  if (!r.ok) throw new Error("Documentation returned HTTP " + r.status);
  const reader=r.body.getReader(); let size=0, chunks=[];
  while (size<200000) {
    const {done,value}=await reader.read(); if (done) break;
    chunks.push(Buffer.from(value)); size+=value.length;
  }
  await reader.cancel();
  const text=Buffer.concat(chunks).toString("utf8").replace(/<script[\s\S]*?<\/script>/gi," ")
    .replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,30000);
  return {url:url.href,text};
}
async function devices() {
  let adb="adb";
  for (const p of [path.join(os.homedir(),"android-tools/sdk/platform-tools/adb"),
      path.join(os.homedir(),"platform-tools",process.platform==="win32"?"adb.exe":"adb")]) {
    try { await fs.access(p); adb=p; break; } catch {}
  }
  const result={android:await command(adb,["devices","-l"],undefined,20000)};
  if (process.platform==="darwin") result.apple=await command("xcrun",["devicectl","list","devices"],undefined,30000);
  return result;
}
async function listModels(endpoint) {
  const url=localEndpoint(endpoint); url.pathname="/api/tags";
  const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000)});
  if (!r.ok) throw new Error("Ollama returned HTTP "+r.status);
  return await r.json();
}
ipcMain.handle("forge:action",async (event,action,p={})=>{
  try {
    if (!win || event.sender!==win.webContents || !event.senderFrame.url.startsWith("file:")) throw new Error("Invalid sender.");
    if (action==="list_models") return await listModels(p.endpoint);
    if (action==="choose") {
      const r=await dialog.showOpenDialog(win,{properties:["openDirectory","createDirectory"]});
      if (r.canceled || !r.filePaths.length) return {};
      root=await fs.realpath(r.filePaths[0]); return {path:root};
    }
    if (action==="inspect") {
      requireRoot();
      return {workspace:root,files:await listFiles(root),git:await command("git",["-c","core.fsmonitor=false","status","--short"],root,20000)};
    }
    if (action==="devices") return await devices();
    if (action==="research") return await research(String(p.url));
    if (action==="propose") return await propose(p);
    if (action==="apply") {
      requireRoot(); validateFiles(p.files);
      await confirm("Apply " + p.files.length + " reviewed files?", "Existing files in " + root + " may be overwritten.");
      return {written:await applyFiles(root,p.files)};
    }
    if (action==="test" || action==="build") return await checkCommand(action);
    if (action==="share") {
      const r=await dialog.showSaveDialog(win,{defaultPath:"forgedesk-brief.json"});
      if (!r.canceled && r.filePath) await fs.writeFile(r.filePath,String(p.text),"utf8");
      return {ok:!r.canceled};
    }
    throw new Error("Unsupported action.");
  } catch(e) { return {error:e.message||"Action failed."}; }
});
app.whenReady().then(createWindow);
app.on("activate",()=>{if (!BrowserWindow.getAllWindows().length) createWindow();});
app.on("window-all-closed",()=>app.quit());
