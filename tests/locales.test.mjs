import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {FIRST_WAVE_LOCALES,applyLocale,createLocaleManifest,createTranslator,formatCurrencyMinor,localeDirection,parseAcceptLanguage,resolveLocale} from "../sdk/locales.mjs";

test("first-wave targets match the documented plan without falsely claiming app translations",async()=>{
 const result=createLocaleManifest();
 const plan=JSON.parse(await readFile(new URL("../docs/language-rollout-plan.json",import.meta.url),"utf8"));
 assert.deepEqual(FIRST_WAVE_LOCALES,["en","fr","es","de","la","ru","el","tr","hi","sw","ar"]);
 assert.deepEqual(plan.firstWave.map(x=>x.locale),[...FIRST_WAVE_LOCALES]);
 assert.deepEqual(result.supportedLocales,["en"]);
 assert.deepEqual(result.plannedLocales,[...FIRST_WAVE_LOCALES]);
});
test("locale manifests preserve dynamic app-supported locale lists",()=>{
 const result=createLocaleManifest({defaultLocale:"en-us",supportedLocales:["en-US","fr","ar"]});
 assert.equal(result.defaultLocale,"en-US");
 assert.deepEqual(result.supportedLocales,["en-US","fr","ar"]);
 assert.deepEqual(result.plannedLocales,[...FIRST_WAVE_LOCALES]);
 assert.throws(()=>createLocaleManifest({defaultLocale:"de",supportedLocales:["en","fr"]}));
});
test("Accept-Language parsing respects quality and ignores invalid values",()=>{
 assert.deepEqual(parseAcceptLanguage("fr-CA;q=0.8, ar;q=1, bad_tag;q=0.9, en;q=0"),["ar","fr-CA"]);
});
test("locale selection prefers user choice, then route, then browser languages",()=>{
 assert.equal(resolveLocale({preferredLocale:"fr-CA",routeLocale:"ar",acceptLanguage:"en;q=1",supportedLocales:["en","fr","ar"],defaultLocale:"en"}),"fr");
 assert.equal(resolveLocale({routeLocale:"ar-EG",acceptLanguage:"en",supportedLocales:["en","ar"],defaultLocale:"en"}),"ar");
 assert.equal(resolveLocale({acceptLanguage:"es-MX,fr;q=0.7",supportedLocales:["en","fr"],defaultLocale:"en"}),"fr");
});
test("translation uses fallback messages and interpolation",()=>{
 const t=createTranslator({messages:{greeting:"Hello {name}"},fallbackMessages:{save:"Save"}});
 assert.equal(t("greeting",{name:"Amaechi"}),"Hello Amaechi");
 assert.equal(t("save"),"Save");
 assert.equal(t("missing.key"),"missing.key");
});
test("document locale applies BCP 47 and right-to-left direction",()=>{
 const document={documentElement:{}};
 assert.equal(applyLocale(document,"ar-EG"),"ar-EG");
 assert.deepEqual(document.documentElement,{lang:"ar-EG",dir:"rtl"});
 assert.equal(localeDirection("en"),"ltr");
 assert.throws(()=>applyLocale(document,"not a locale"));
});
test("currency formatter uses ISO minor-unit precision",()=>{
 assert.match(formatCurrencyMinor(12345,{currency:"USD",locale:"en-US"}),/123\.45/);
 assert.throws(()=>formatCurrencyMinor(1.5,{currency:"USD"}));
 assert.throws(()=>formatCurrencyMinor(1,{currency:"US"}));
});

test("language negotiation never silently substitutes an incompatible writing system",()=>{
 const supportedLocales=["en","zh-Hans","zh-Hant","sr-Cyrl","sr-Latn"];
 assert.equal(resolveLocale({preferredLocale:"zh-TW",supportedLocales}),"zh-Hant");
 assert.equal(resolveLocale({preferredLocale:"zh-CN",supportedLocales}),"zh-Hans");
 assert.equal(resolveLocale({preferredLocale:"sr-Latn-RS",supportedLocales}),"sr-Latn");
 assert.equal(resolveLocale({preferredLocale:"zh-Hant",supportedLocales:["en","zh-Hans"]}),"en");
 assert.equal(resolveLocale({preferredLocale:"sr-Latn",routeLocale:"fr",supportedLocales:["en","sr-Cyrl","fr"]}),"fr");
 assert.equal(resolveLocale({preferredLocale:"fr-CA",supportedLocales:["en","fr-FR","fr"]}),"fr");
 assert.equal(resolveLocale({preferredLocale:"und-Arab",routeLocale:"fr",supportedLocales:["en","ar","fr"]}),"fr");
});
