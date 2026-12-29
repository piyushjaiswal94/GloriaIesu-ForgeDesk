const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs/promises"), os=require("node:os"), path=require("node:path");
const {safeRelative,safePath,applyFiles,listFiles}=require("../desktop/workspace.cjs");
const {localEndpoint}=require("../desktop/validation.cjs");
test("reject unsafe paths and public AI endpoints",()=>{
  for (const p of ["../x","/tmp/x",".env","a/../x","a\\b","key.pem"]) assert.throws(()=>safeRelative(p));
  assert.throws(()=>localEndpoint("https://example.com"));
  assert.equal(localEndpoint("http://127.0.0.1:11434").port,"11434");
});
test("apply scoped files and refuse symlinks",async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),"forge-test-"));
  try {
    await applyFiles(root,[{path:"src/main.js",content:"hello"}]);
    assert.equal(await fs.readFile(path.join(root,"src/main.js"),"utf8"),"hello");
    await fs.symlink(os.tmpdir(),path.join(root,"link"));
    await assert.rejects(safePath(root,"link/out"));
    assert.deepEqual(await listFiles(root),["src/main.js"]);
  } finally { await fs.rm(root,{recursive:true,force:true}); }
});
