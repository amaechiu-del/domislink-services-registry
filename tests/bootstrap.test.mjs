import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {bootstrapApplication,planBootstrap,inspectExisting} from "../sdk/bootstrap.mjs";
const app={id:"church",repository:"amaechiu-del/domislink-church",origin:"https://church.domislink.com",enabled:["messaging"],locales:{defaultLocale:"en",supportedLocales:["en","fr","ar"]}};
test("dry run reports pending shared integrations and global locale config without writing",async()=>{
 const root=await mkdtemp(join(tmpdir(),"domislink-bootstrap-"));
 try{
  const result=await bootstrapApplication(root,app);
  assert.equal(result.dryRun,true);
  assert.equal(result.written.length,0);
  assert.equal(result.readiness.ready,false);
  assert.equal(result.locales.supportedLocales.length,3);
 }finally{await rm(root,{recursive:true,force:true});}
});
test("explicit write creates integration and locale metadata without secrets or overwriting",async()=>{
 const root=await mkdtemp(join(tmpdir(),"domislink-bootstrap-"));
 try{
  const result=await bootstrapApplication(root,app,{dryRun:false});
  assert.equal(result.written.length,3);
  const manifest=JSON.parse(await readFile(join(root,".domislink/integrations.json"),"utf8"));
  assert.equal(manifest.integrations.find(x=>x.key==="messaging").enabled,true);
  assert.equal(manifest.integrations.find(x=>x.key==="advertising").enabled,true);
  assert.equal(manifest.integrations.find(x=>x.key==="payments").enabled,true);
  const locales=JSON.parse(await readFile(join(root,".domislink/locales.json"),"utf8"));
  assert.deepEqual(locales.supportedLocales,["en","fr","ar"]);
  assert.equal((await inspectExisting(root)).ready,false);
  await assert.rejects(bootstrapApplication(root,app,{dryRun:false}),/EEXIST/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test("unknown centre and invalid locale fail closed",()=>{
 assert.throws(()=>planBootstrap({...app,enabled:["paid-unknown"]}));
 assert.throws(()=>planBootstrap({...app,locales:{defaultLocale:"en",supportedLocales:["en","not a locale"]}}));
});
