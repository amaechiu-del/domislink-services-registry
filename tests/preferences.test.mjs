import test from "node:test";
import assert from "node:assert/strict";
import {createAdoptionEngine} from "../sdk/adoption.mjs";
import {createPreferenceController} from "../sdk/preferences.mjs";

function fixture(initial={}){
 let saved={...initial};
 const engine=createAdoptionEngine({supportedLocales:["en","fr","ar"],plannedLocales:["en","fr","ar","es","de"],defaultLocale:"en",supportedCurrencies:["NGN","USD","EUR"],defaultCurrency:"NGN"});
 const controller=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>({...saved}),writePreferences:async value=>{saved={...value};}});
 return {controller,get saved(){return saved}};
}
test("profile-backed preference controller persists and resolves user choices",async()=>{
 const f=fixture();
 const result=await f.controller.set({locale:"fr-CA",currency:"eur"});
 assert.deepEqual(f.saved,{locale:"fr",currency:"EUR"});
 assert.equal(result.locale,"fr");
 assert.equal(result.preferredLocale,"fr");
 assert.equal(result.localeStatus,"available");
 assert.equal(result.currency,"EUR");
 assert.equal((await f.controller.get()).currency,"EUR");
});
test("planned locale preference is saved with honest default-language fallback",async()=>{
 const f=fixture();
 const result=await f.controller.set({locale:"es-MX"});
 assert.deepEqual(f.saved,{locale:"es"});
 assert.equal(result.preferredLocale,"es");
 assert.equal(result.locale,"en");
 assert.equal(result.localeStatus,"saved-preference-fallback");
 assert.equal(result.direction,"ltr");
 assert.equal((await f.controller.get()).localeStatus,"saved-preference-fallback");
});
test("preference changes reject unplanned locales and unsupported currencies without writing",async()=>{
 const f=fixture({locale:"en"});
 await assert.rejects(f.controller.set({locale:"zh"}),/not enabled/);
 await assert.rejects(f.controller.set({currency:"JPY"}),/not enabled/);
 assert.deepEqual(f.saved,{locale:"en"});
});
test("clearing one preference preserves the other; clear resets both",async()=>{
 const f=fixture({locale:"fr",currency:"EUR"});
 await f.controller.set({locale:null});
 assert.deepEqual(f.saved,{currency:"EUR"});
 assert.equal((await f.controller.get()).currency,"EUR");
 await f.controller.clear();
 assert.deepEqual(f.saved,{});
 const result=await f.controller.get();
 assert.equal(result.locale,"en");
 assert.equal(result.preferredLocale,null);
 assert.equal(result.localeStatus,"available");
 assert.equal(result.currency,"NGN");
});
test("profile adapter is required and malformed stored state fails closed",async()=>{
 const engine=createAdoptionEngine();
 assert.throws(()=>createPreferenceController({adoptionEngine:engine}),/adapters required/);
 const controller=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>[],writePreferences:async()=>{}});
 await assert.rejects(controller.get(),/object/);
});

test("clear preserves unrelated account settings and cannot resurrect stale context",async()=>{
 let saved={locale:"fr",currency:"EUR",notifications:true,theme:"dark"};
 const engine=createAdoptionEngine({supportedLocales:["en","fr"],supportedCurrencies:["NGN","EUR"]});
 const controller=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>saved,writePreferences:async next=>{saved=next},context:{userPreferences:{locale:"fr",currency:"EUR"},tenantSettings:{currency:"NGN"}}});
 assert.equal((await controller.get()).locale,"fr");
 assert.equal((await controller.clear()).currency,"NGN");
 assert.deepEqual(saved,{notifications:true,theme:"dark"});
 const next=await controller.get();assert.equal(next.locale,"en");assert.equal(next.preferredLocale,null);assert.equal(next.currency,"NGN");
});
test("concurrent same-controller writes retain both choices and unrelated fields",async()=>{
 let saved={theme:"dark"};
 const engine=createAdoptionEngine({supportedLocales:["en","fr"],supportedCurrencies:["NGN","EUR"]});
 const c=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>({...saved}),writePreferences:async next=>{await new Promise(resolve=>setTimeout(resolve,15));saved=next}});
 await Promise.all([c.set({locale:"fr"}),c.set({currency:"EUR"})]);
 assert.deepEqual(saved,{theme:"dark",locale:"fr",currency:"EUR"});
 assert.equal((await c.get()).currency,"EUR");
});
test("queued failure does not poison subsequent writes",async()=>{
 const engine=createAdoptionEngine({supportedLocales:["en","fr"],supportedCurrencies:["NGN","EUR"]});let saved={},fail=true;
 const c=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>saved,writePreferences:async next=>{if(fail){fail=false;throw Error("storage unavailable")}saved=next}});
 await assert.rejects(c.set({locale:"fr"}),/storage unavailable/);
 await c.set({currency:"EUR"});
 assert.deepEqual(saved,{currency:"EUR"});
});
test("atomic adapter supports cross-controller updates without losing other fields",async()=>{
 const engine=createAdoptionEngine({supportedLocales:["en","fr"],supportedCurrencies:["NGN","EUR"]});
 let saved={theme:"dark"},lock=Promise.resolve(),transactions=0;
 const adapter=transform=>{const next=lock.then(async()=>{const snapshot=transform(saved);await new Promise(resolve=>setTimeout(resolve,3));saved=snapshot;transactions++;return {...saved}});lock=next.catch(()=>{});return next};
 const a=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>saved,updatePreferences:adapter});
 const b=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>saved,updatePreferences:adapter});
 await Promise.all([a.set({locale:"fr"}),b.set({currency:"EUR"})]);assert.deepEqual(saved,{theme:"dark",locale:"fr",currency:"EUR"});assert.equal(transactions,2);
 await a.clear();assert.deepEqual(saved,{theme:"dark"});assert.equal((await b.get()).currency,"NGN");
});
test("invalid context or mutation does not call the write adapter",async()=>{
 const engine=createAdoptionEngine();let writes=0;
 const c=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>({theme:"dark"}),writePreferences:async()=>{writes++},context:async()=>{throw Error("session unavailable")}});
 await assert.rejects(c.set({currency:"NGN"}),/session unavailable/);
 await assert.rejects(c.set({locale:"xx"}),/not enabled/);
 assert.equal(writes,0);
});

test("preference persistence preserves script, and unsupported scripts fail without writes",async()=>{
 let saved={};const e=createAdoptionEngine({supportedLocales:["en","zh-Hans","sr-Cyrl"],plannedLocales:["zh-Hant"]});
 const c=createPreferenceController({adoptionEngine:e,readPreferences:async()=>saved,writePreferences:async next=>{saved=next}});
 const result=await c.set({locale:"zh-TW"});
 assert.equal(saved.locale,"zh-Hant");assert.equal(result.locale,"en");
 assert.equal(result.localeStatus,"saved-preference-fallback");
 await assert.rejects(c.set({locale:"sr-Latn"}),/not enabled/);
 assert.equal(saved.locale,"zh-Hant");
});
