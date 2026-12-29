"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");
const ignored = new Set(["node_modules","build","dist","target","artifacts",".git",".gradle",".idea",".next"]);
function safeRelative(name) {
  if (typeof name !== "string" || !name || name.length>240 || name.includes("\\") || name.includes("\0") ||
      path.isAbsolute(name) || /^[A-Za-z]:/.test(name)) throw new Error("Invalid file path.");
  const parts=name.split("/");
  if (parts.some(p => !p || p==="." || p===".." || p.startsWith(".") ||
      /(?:^|[._-])(secret|credential|password|token|private|keystore)(?:$|[._-])/i.test(p) ||
      /\.(pem|key|p12|pfx|jks|keystore)$/i.test(p))) throw new Error("Protected or invalid file path: " + name);
  return parts;
}
async function safePath(root,name) {
  const parts=safeRelative(name);
  let cursor=await fs.realpath(root);
  for (const part of parts) {
    cursor=path.join(cursor,part);
    try { if ((await fs.lstat(cursor)).isSymbolicLink()) throw new Error("Symbolic links are not allowed."); }
    catch (e) { if (e.code!=="ENOENT") throw e; }
  }
  return cursor;
}
async function listFiles(root) {
  const result=[];
  async function walk(dir,rel,depth) {
    if (depth>4 || result.length>=400) return;
    const items=await fs.readdir(dir,{withFileTypes:true});
    for (const item of items) {
      if (result.length>=400) break;
      if (item.name.startsWith(".") || ignored.has(item.name) || item.isSymbolicLink()) continue;
      const next=rel ? rel+"/"+item.name : item.name;
      try { safeRelative(next); } catch { continue; }
      if (item.isDirectory()) await walk(path.join(dir,item.name),next,depth+1);
      else if (item.isFile()) result.push(next);
    }
  }
  await walk(root,"",0);
  return result;
}
function validateFiles(files) {
  if (!Array.isArray(files) || !files.length || files.length>20) throw new Error("A proposal needs 1–20 files.");
  const names=new Set();
  for (const f of files) {
    safeRelative(f.path);
    if (names.has(f.path) || typeof f.content!=="string" || Buffer.byteLength(f.content)>200000)
      throw new Error("Duplicate or oversized file.");
    names.add(f.path);
  }
}
async function applyFiles(root,files) {
  validateFiles(files);
  const paths=await Promise.all(files.map(f=>safePath(root,f.path)));
  for (let i=0;i<files.length;i++) {
    await fs.mkdir(path.dirname(paths[i]),{recursive:true});
    await safePath(root,files[i].path);
    await fs.writeFile(paths[i],files[i].content,"utf8");
  }
  return paths;
}
module.exports={safeRelative,safePath,listFiles,validateFiles,applyFiles};
