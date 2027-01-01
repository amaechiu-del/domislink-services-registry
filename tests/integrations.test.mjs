import test from "node:test";
import assert from "node:assert/strict";
import {createIntegrationManifest,assessIntegrationManifest,CENTRES} from "../sdk/integrations.mjs";
const input={id:"church",repository:"amaechiu-del/domislink-church",origin:"https://church.domislink.com"};
test("new apps include global identity, payments, ads and language centres",()=>{
 const m=createIntegrationManifest(input);
 assert.equal(m.schemaVersion,2);
 for(const key of ["identity","payments","advertising","languages"])assert.equal(m.integrations.find(x=>x.key===key).enabled,true);
 assert.equal(m.integrations.every(x=>x.state==="unverified"),true);
 assert.equal(assessIntegrationManifest(m).ready,false);
});
test("optional integrations are explicit",()=>{
 const m=createIntegrationManifest({...input,enabled:["messaging","whatsapp"]});
 assert.equal(m.integrations.find(x=>x.key==="messaging").enabled,true);
 assert.equal(m.integrations.find(x=>x.key==="whatsapp").enabled,true);
});
test("rejects invalid origins and unknown centres",()=>{
 assert.throws(()=>createIntegrationManifest({...input,origin:"http://church.domislink.com"}));
 assert.throws(()=>createIntegrationManifest({...input,enabled:["unknown"]}));
});
test("verified required integrations satisfy policy",()=>{
 const m=createIntegrationManifest(input);
 m.integrations.forEach(x=>{if(x.enabled)x.state="verified";});
 assert.equal(assessIntegrationManifest(m).ready,true);
});
test("version one manifests are explicitly marked for migration",()=>{
 const legacy={schemaVersion:1,integrations:Object.keys(CENTRES).slice(0,6).map(key=>({key,enabled:true,state:"verified"}))};
 const result=assessIntegrationManifest(legacy);
 assert.equal(result.ready,false);
 assert.equal(result.upgradeRequired,true);
 assert.ok(result.errors.some(x=>x.includes("schemaVersion 2")));
});
test("duplicate and unknown centres fail closed",()=>{
 const m=createIntegrationManifest(input);
 m.integrations.push({...m.integrations[0]});
 m.integrations.push({key:"made-up",enabled:true,state:"verified"});
 const result=assessIntegrationManifest(m);
 assert.equal(result.ready,false);
 assert.ok(result.errors.some(x=>x.includes("duplicate")));
 assert.ok(result.errors.some(x=>x.includes("Unknown integration")));
});
