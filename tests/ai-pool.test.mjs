import test from "node:test";
import assert from "node:assert/strict";
import {AiPoolExhaustedError,createFreeAiPool} from "../sdk/ai-pool.mjs";

function engine(id,overrides={}){
 return {id,provider:"provider-"+id,priority:0,freeTier:true,paidBillingEnabled:false,tasks:["chat","translation"],locales:["en","fr","ar"],regions:["NG","GB"],dataClasses:["public","internal"],...overrides};
}
function error(code,retryAfterMs){return Object.assign(new Error(code),{code,retryAfterMs});}

test("pool validates one to ten free engines and rejects paid or duplicate routes",()=>{
 assert.throws(()=>createFreeAiPool({engines:[]}),/one and ten/);
 assert.throws(()=>createFreeAiPool({engines:Array.from({length:11},(_,i)=>engine("engine-"+i))}),/one and ten/);
 assert.throws(()=>createFreeAiPool({engines:[engine("alpha",{paidBillingEnabled:true})],invoke:async()=>{}}),/disable paid billing/);
 assert.throws(()=>createFreeAiPool({engines:[engine("alpha"),engine("alpha")],invoke:async()=>{}}),/unique/);
});
test("quota exhaustion automatically falls through to the next free engine",async()=>{
 const calls=[],events=[];
 const pool=createFreeAiPool({engines:[engine("primary"),engine("backup",{priority:1})],invoke:async current=>{calls.push(current.id);if(current.id==="primary")throw error("quota_exhausted",30_000);return "answer";},now:()=>1000,onEvent:event=>events.push(event)});
 const result=await pool.run({task:"chat",input:"hello",locale:"en",region:"NG",requestId:"req-1"});
 assert.equal(result.result,"answer");
 assert.equal(result.engineId,"backup");
 assert.deepEqual(calls,["primary","backup"]);
 assert.equal(result.fallbackCount,1);
 assert.ok(events.some(event=>event.type==="engine-fallback"));
 assert.equal((await pool.status())[0].available,false);
});
test("persisted cooldown survives router recreation and reports next reset",async()=>{
 let now=1000;const store=new Map(),storeAdapter={get:async id=>store.get(id),put:async(id,value)=>store.set(id,value)};
 const first=createFreeAiPool({engines:[engine("primary")],invoke:async()=>{throw error("rate_limited",45_000);},now:()=>now,stateStore:storeAdapter});
 await assert.rejects(first.run({task:"chat",region:"NG"}),caught=>caught instanceof AiPoolExhaustedError&&caught.nextResetAt===46_000);
 const second=createFreeAiPool({engines:[engine("primary")],invoke:async()=>{assert.fail("cooling engine must not be called");},now:()=>now,stateStore:storeAdapter});
 await assert.rejects(second.run({task:"chat",region:"NG"}),caught=>caught.code==="AI_POOL_EXHAUSTED"&&caught.nextResetAt===46_000);
 now=46_000;
 const third=createFreeAiPool({engines:[engine("primary")],invoke:async()=>"ready",now:()=>now,stateStore:storeAdapter});
 assert.equal((await third.run({task:"chat",region:"NG"})).result,"ready");
});
test("task, locale, region and data classification restrict eligible engines",async()=>{
 const pool=createFreeAiPool({engines:[engine("sensitive-only",{tasks:["translation"],dataClasses:["sensitive"],regions:["GB"],locales:["ar"]}),engine("public",{priority:1,tasks:["translation"],dataClasses:["public"],regions:["NG"],locales:["fr"]})],invoke:async current=>current.id});
 const result=await pool.run({task:"translation",locale:"fr-CA",region:"NG",dataClass:"public"});
 assert.equal(result.engineId,"public");
 await assert.rejects(pool.run({task:"chat",locale:"fr",region:"NG",dataClass:"public"}),caught=>caught.reason==="no-compatible-free-engine");
});
test("billing-required engines enter manual hold and no paid route is used",async()=>{
 const calls=[];
 const pool=createFreeAiPool({engines:[engine("needs-payment"),engine("backup",{priority:1})],invoke:async current=>{calls.push(current.id);if(current.id==="needs-payment")throw error("billing_required");return "free-result";}});
 const result=await pool.run({task:"chat",region:"NG"});
 assert.equal(result.engineId,"backup");
 assert.deepEqual(calls,["needs-payment","backup"]);
 assert.equal((await pool.status())[0].manualHold,true);
});
test("unclassified errors stop immediately and do not trigger fallback",async()=>{
 let calls=0;
 const pool=createFreeAiPool({engines:[engine("primary"),engine("backup",{priority:1})],invoke:async()=>{calls++;throw error("invalid_request");}});
 await assert.rejects(pool.run({task:"chat",region:"NG"}),/invalid_request/);
 assert.equal(calls,1);
});
test("events never include user prompt or provider credentials",async()=>{
 const events=[];
 const pool=createFreeAiPool({engines:[engine("primary")],invoke:async()=>"ok",onEvent:event=>events.push(event)});
 await pool.run({task:"chat",input:"private text",requestId:"id-1",region:"NG"});
 assert.equal(JSON.stringify(events).includes("private text"),false);
 assert.equal(JSON.stringify(events).includes("id-1"),false);
});

test("region-restricted engines are not used when request region is unknown",async()=>{
 let calls=0;
 const pool=createFreeAiPool({engines:[engine("regional")],invoke:async()=>{calls++;return "answer";}});
 await assert.rejects(pool.run({task:"chat"}),caught=>caught.reason==="no-compatible-free-engine");
 assert.equal(calls,0);
});
