import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import {bootstrapApplication,planBootstrap,inspectExisting} from "../sdk/bootstrap.mjs";
const app={id:"church",repository:"amaechiu-del/domislink-church",origin:"https://church.domislink.com",enabled:["messaging"],locales:{defaultLocale:"en",supportedLocales:["en","fr","ar"]},adoption:{defaultCurrency:"NGN",supportedCurrencies:["NGN","USD","EUR"],regionCurrencyMap:{NG:"NGN",US:"USD",FR:"EUR"}}};
test("dry run reports pending shared integrations and language/currency adoption without writing",async()=>{
 const root=await mkdtemp(join(tmpdir(),"domislink-bootstrap-"));
 try{
  const result=await bootstrapApplication(root,app);
  assert.equal(result.dryRun,true);
  assert.equal(result.written.length,0);
  assert.equal(result.readiness.ready,false);
  assert.equal(result.locales.supportedLocales.length,3);
  assert.deepEqual(result.adoption.regionCurrencyMap,{NG:"NGN",US:"USD",FR:"EUR"});
 }finally{await rm(root,{recursive:true,force:true});}
});
test("explicit write creates adoption metadata without secrets or overwriting",async()=>{
 const root=await mkdtemp(join(tmpdir(),"domislink-bootstrap-"));
 try{
  const result=await bootstrapApplication(root,app,{dryRun:false});
  assert.equal(result.written.length,8);
  const manifest=JSON.parse(await readFile(join(root,".domislink/integrations.json"),"utf8"));
  assert.equal(manifest.integrations.find(x=>x.key==="messaging").enabled,true);
  assert.equal(manifest.integrations.find(x=>x.key==="advertising").enabled,true);
  assert.equal(manifest.integrations.find(x=>x.key==="payments").enabled,true);
  const locales=JSON.parse(await readFile(join(root,".domislink/locales.json"),"utf8"));
  assert.deepEqual(locales.supportedLocales,["en","fr","ar"]);
  const adoption=JSON.parse(await readFile(join(root,".domislink/adoption.json"),"utf8"));
  assert.deepEqual(adoption.supportedCurrencies,["NGN","USD","EUR"]);
  assert.equal(adoption.defaultCurrency,"NGN");
  const runtime=await import(pathToFileURL(join(root,".domislink/sdk/runtime.mjs")).href);
  const choice=runtime.adoptionEngine.resolve({userPreferences:{locale:"fr",currency:"EUR"}});
  assert.equal(choice.locale,"fr");
  assert.equal(choice.currency,"EUR");
  let profile={};
  const controller=runtime.connectPreferenceStore({readPreferences:async()=>profile,writePreferences:async value=>{profile=value;}});
  await controller.set({locale:"fr",currency:"EUR"});
  assert.deepEqual(profile,{locale:"fr",currency:"EUR"});
  profile.theme="dark";
  const atomic=runtime.connectPreferenceStore({readPreferences:async()=>profile,updatePreferences:async transform=>{profile=transform(profile);return profile;}});
  await atomic.clear();
  assert.deepEqual(profile,{theme:"dark"});
  await atomic.set({locale:"ar"});
  assert.equal((await atomic.get()).direction,"rtl");
  assert.deepEqual(profile,{theme:"dark",locale:"ar"});
  assert.equal((await readFile(join(root,".domislink/sdk/locales.mjs"),"utf8")).includes("export function resolveLocale"),true);
  assert.equal((await inspectExisting(root)).ready,false);
  await assert.rejects(bootstrapApplication(root,app,{dryRun:false}),/EEXIST/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test("unknown centre, invalid locale and unsupported app currency fail closed",()=>{
 assert.throws(()=>planBootstrap({...app,enabled:["paid-unknown"]}));
 assert.throws(()=>planBootstrap({...app,locales:{defaultLocale:"en",supportedLocales:["en","not a locale"]}}));
 assert.throws(()=>planBootstrap({...app,adoption:{defaultCurrency:"USD",supportedCurrencies:["NGN"]}}));
});
