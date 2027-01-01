import test from "node:test";
import assert from "node:assert/strict";
import {auditLocaleBundles} from "../sdk/locale-bundles.mjs";

const english={home:{title:"Welcome, {name}",items:"{count} items"},actions:{save:"Save"}};
test("complete reviewed bundles become supported with locale canonicalization",()=>{
 const report=auditLocaleBundles({defaultLocale:"en",plannedLocales:["fr-FR"],bundles:{en:english,"fr-FR":{home:{title:"Bienvenue, {name}",items:"{count} éléments"},actions:{save:"Enregistrer"}}},reviewedLocales:["fr-FR"]});
 assert.deepEqual(report.supportedLocales,["en","fr-FR"]);
 assert.equal(report.locales[1].locale,"fr-FR");
 assert.equal(report.locales[1].status,"available");
 assert.equal(report.ready,true);
});
test("missing and extra messages block locale availability",()=>{
 const report=auditLocaleBundles({defaultLocale:"en",plannedLocales:["fr"],bundles:{en:english,fr:{home:{title:"Bienvenue, {name}"},actions:{save:"Enregistrer",cancel:"Annuler"}}},reviewedLocales:["fr"]});
 assert.deepEqual(report.supportedLocales,["en"]);
 assert.equal(report.locales[1].status,"incomplete");
 assert.ok(report.locales[1].errors.some(error=>error.includes("missing message: home.items")));
 assert.ok(report.locales[1].errors.some(error=>error.includes("unexpected message: actions.cancel")));
});
test("placeholder mismatches and unreviewed bundles block availability",()=>{
 const report=auditLocaleBundles({defaultLocale:"en",plannedLocales:["fr","ar"],bundles:{en:english,fr:{home:{title:"Bienvenue, {user}",items:"{count} éléments"},actions:{save:"Enregistrer"}},ar:english},reviewedLocales:["fr"]});
 assert.equal(report.locales.find(row=>row.locale==="fr").status,"incomplete");
 assert.ok(report.locales.find(row=>row.locale==="fr").errors.some(error=>error.includes("placeholder mismatch")));
 assert.equal(report.locales.find(row=>row.locale==="ar").status,"review-required");
 assert.deepEqual(report.supportedLocales,["en"]);
});
test("missing translation stays planned and default bundle is mandatory",()=>{
 const report=auditLocaleBundles({defaultLocale:"en",plannedLocales:["fr","ar"],bundles:{en:english}});
 assert.equal(report.locales.find(row=>row.locale==="fr").status,"missing");
 assert.deepEqual(report.supportedLocales,["en"]);
 assert.throws(()=>auditLocaleBundles({defaultLocale:"en",bundles:{}}),/Default locale bundle/);
});
test("invalid bundle structures and tags fail closed",()=>{
 assert.throws(()=>auditLocaleBundles({bundles:{en:{x:1}}}),/strings or nested objects/);
 assert.throws(()=>auditLocaleBundles({defaultLocale:"en",bundles:{en:english},plannedLocales:["bad tag"]}),/Invalid planned locale/);
});
