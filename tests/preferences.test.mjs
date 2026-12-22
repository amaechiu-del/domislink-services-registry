import test from "node:test";
import assert from "node:assert/strict";
import {createAdoptionEngine} from "../sdk/adoption.mjs";
import {createPreferenceController} from "../sdk/preferences.mjs";

function fixture(initial={}){
 let saved={...initial};
 const engine=createAdoptionEngine({supportedLocales:["en","fr","ar"],defaultLocale:"en",supportedCurrencies:["NGN","USD","EUR"],defaultCurrency:"NGN"});
 const controller=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>({...saved}),writePreferences:async value=>{saved={...value};}});
 return {controller,get saved(){return saved}};
}
test("profile-backed preference controller persists and resolves user choices",async()=>{
 const f=fixture();
 const result=await f.controller.set({locale:"fr-CA",currency:"eur"});
 assert.deepEqual(f.saved,{locale:"fr",currency:"EUR"});
 assert.equal(result.locale,"fr");
 assert.equal(result.currency,"EUR");
 assert.equal((await f.controller.get()).currency,"EUR");
});
test("preference changes reject disabled locales and currencies without writing",async()=>{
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
 assert.equal(result.currency,"NGN");
});
test("profile adapter is required and malformed stored state fails closed",async()=>{
 const engine=createAdoptionEngine();
 assert.throws(()=>createPreferenceController({adoptionEngine:engine}),/adapters required/);
 const controller=createPreferenceController({adoptionEngine:engine,readPreferences:async()=>[],writePreferences:async()=>{}});
 await assert.rejects(controller.get(),/object/);
});
