import test from "node:test";
import assert from "node:assert/strict";
import {createAdoptionEngine} from "../sdk/adoption.mjs";

const engine=createAdoptionEngine({
 supportedLocales:["en","fr","ar"],
 defaultLocale:"en",
 plannedLocales:["en","fr","ar"],
 supportedCurrencies:["NGN","USD","EUR","GBP","AED"],
 defaultCurrency:"NGN",
 regionCurrencyMap:{NG:"NGN",US:"USD",GB:"GBP",FR:"EUR",AE:"AED"}
});
test("user-selected locale and currency override tenant, app and browser defaults",()=>{
 const choice=engine.resolve({userPreferences:{locale:"fr",currency:"EUR"},tenantSettings:{locale:"ar",currency:"AED"},appSettings:{locale:"en",currency:"NGN"},routeLocale:"en",acceptLanguage:"ar"});
 assert.deepEqual(choice,{locale:"fr",preferredLocale:"fr",localeStatus:"available",direction:"ltr",currency:"EUR",currencySource:"user",region:null});
});
test("tenant and app choices override region adoption in priority order",()=>{
 assert.equal(engine.resolve({tenantSettings:{locale:"ar",currency:"AED"},region:"GB"}).currency,"AED");
 assert.equal(engine.resolve({appSettings:{currency:"USD"},region:"GB"}).currency,"USD");
 assert.equal(engine.resolve({region:"GB"}).currency,"GBP");
});
test("browser language and explicit region select locale and regional currency",()=>{
 const choice=engine.resolve({acceptLanguage:"ar-EG,fr;q=0.8",region:"AE"});
 assert.equal(choice.locale,"ar");
 assert.equal(choice.direction,"rtl");
 assert.equal(choice.currency,"AED");
 assert.equal(choice.currencySource,"region-policy");
});
test("unsupported or invalid explicit currencies fail closed",()=>{
 assert.throws(()=>engine.resolve({userPreferences:{currency:"JPY"}}),/not enabled/);
 assert.throws(()=>engine.resolve({tenantSettings:{currency:"bad"}}),/three-letter/);
});
test("currency display uses the adopted locale and currency",()=>{
 const choice=engine.resolve({userPreferences:{locale:"fr",currency:"EUR"}});
 assert.match(engine.formatCurrency(12345,choice),/123,45|123\.45/);
});
test("unknown regions use the configured app currency without geolocation",()=>{
 const choice=engine.resolve({region:"XX",acceptLanguage:"en-US"});
 assert.equal(choice.currency,"NGN");
 assert.equal(choice.currencySource,"app-default");
 assert.equal(choice.region,null);
});
