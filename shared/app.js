"use strict";
const $ = id => document.getElementById(id);
let workspace = "", proposal = [], docs = "";
const status = text => { $("status").textContent = text; };
async function call(action, payload = {}) {
  let result;
  if (window.forge?.invoke) result = await window.forge.invoke(action,payload);
  else if (window.ForgeNative) result = JSON.parse(window.ForgeNative.invoke(action,JSON.stringify(payload)));
  else if (window.webkit?.messageHandlers?.forge) result = await window.webkit.messageHandlers.forge.postMessage({action,payload});
  else throw new Error("This action requires the ForgeDesk app.");
  if (result?.error) throw new Error(result.error);
  return result;
}
function output(result) { $("output").textContent = typeof result === "string" ? result : JSON.stringify(result,null,2); }
function run(id, fn) {
  $(id).onclick = async () => {
    $(id).disabled = true;
    try { await fn(); } catch(e) { status(e.message); }
    finally { $(id).disabled = false; }
  };
}
function brief() {
  const prompt = $("prompt").value.trim();
  if (!prompt) throw new Error("Enter a development request first.");
  return {prompt, contextFile:$("contextFile").value.trim(), documentation:$("doc").value.trim(), created:new Date().toISOString()};
}
run("choose",async () => {
  const r = await call("choose");
  if (r.path) { workspace = r.path; $("workspace").textContent = workspace; proposal=[]; $("proposal").hidden=true; status("Workspace selected."); }
});
run("inspect",async () => { const r=await call("inspect"); output(r); status("Project inspected."); });
run("devices",async () => { const r=await call("devices"); output(r); status("Device inspection finished."); });
run("research",async () => {
  const url=$("doc").value.trim();
  if (!url) throw new Error("Enter an official documentation URL first.");
  const r=await call("research",{url}); docs=r.text; $("researchStatus").textContent="Documentation loaded from " + r.url + " (" + docs.length + " characters).";
  status("Documentation is ready for the next proposal.");
});
run("propose",async () => {
  const request=brief();
  const settings=JSON.parse(localStorage.getItem("forge.settings") || "{}");
  if (!settings.model) throw new Error("Set an installed local AI model in Local AI first.");
  status("Requesting a proposal from your local model…");
  const r=await call("propose",{...request,...settings,documentationText:docs});
  if (!Array.isArray(r.files) || !r.files.length) throw new Error("The model returned no files.");
  proposal=r.files;
  $("summary").textContent=r.summary || "Review each full file before applying.";
  const root=$("files"); root.replaceChildren();
  for (const file of proposal) {
    const detail=document.createElement("details"), label=document.createElement("summary"), content=document.createElement("pre");
    label.textContent=file.path; content.textContent=file.content; detail.append(label,content); root.append(detail);
  }
  $("proposal").hidden=false; status("Proposal ready. Files have not been changed.");
});
run("apply",async () => {
  if (!proposal.length) return;
  const r=await call("apply",{files:proposal});
  proposal=[]; $("proposal").hidden=true; output(r); status("Files applied.");
});
for (const action of ["test","build"]) run(action,async () => {
  status("Waiting for confirmation and command output…");
  const r=await call(action); output(r); status("Check finished.");
});
run("share",async () => { const text=JSON.stringify(brief(),null,2); await call("share",{text}); status("Brief shared or saved."); });
$("settings").onclick=() => { $("settingsPanel").hidden=!$("settingsPanel").hidden; };
let settings={};
try { settings=JSON.parse(localStorage.getItem("forge.settings") || "{}"); } catch {}
$("endpoint").value=settings.endpoint || "http://127.0.0.1:11434"; $("model").value=settings.model || "";
$("saveSettings").onclick=() => {
  localStorage.setItem("forge.settings",JSON.stringify({endpoint:$("endpoint").value.trim(),model:$("model").value.trim()}));
  $("settingsPanel").hidden=true; status("Local AI settings saved.");
};

$("refreshModels").onclick = async () => {
  $("modelStatus").textContent="Connecting…";
  try {
    const endpoint=$("endpoint").value.trim();
    const result=await call("list_models",{endpoint});
    const names=(result.models||[]).map(m=>m.name).filter(n=>n&&!/cloud/i.test(n));
    $("modelList").replaceChildren(...names.map(n=>new Option(n,n)));
    if (names.length && !names.includes($("model").value)) $("model").value=names[0];
    $("modelStatus").textContent=names.length+" local models found.";
  } catch(e) { $("modelStatus").textContent=e.message; }
};
