import {mkdir,writeFile,readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {createIntegrationManifest,assessIntegrationManifest} from "./integrations.mjs";
import {createLocaleManifest} from "./locales.mjs";
import {createAdoptionEngine} from "./adoption.mjs";

/** Create shared integration, locale and currency-adoption configuration; no network calls or deployment. */
export function planBootstrap(options){
 const manifest=createIntegrationManifest(options);
 const locales=createLocaleManifest(options.locales);
 const adoptionEngine=createAdoptionEngine({
  supportedLocales:locales.supportedLocales,
  defaultLocale:locales.defaultLocale,
  plannedLocales:locales.plannedLocales,
  ...(options.adoption||{})
 });
 const adoption=adoptionEngine.config;
 const readiness=assessIntegrationManifest(manifest);
 return {manifest,locales,adoption,readiness,files:[
  {path:".domislink/integrations.json",content:JSON.stringify(manifest,null,2)+"\n"},
  {path:".domislink/locales.json",content:JSON.stringify(locales,null,2)+"\n"},
  {path:".domislink/adoption.json",content:JSON.stringify(adoption,null,2)+"\n"},
  {path:".domislink/readiness.json",content:JSON.stringify(readiness,null,2)+"\n"}
 ]};
}
export async function bootstrapApplication(root,options,{dryRun=true}={}){
 if(typeof root!=="string"||!root.trim())throw new TypeError("Target directory required");
 const target=resolve(root),plan=planBootstrap(options);
 const [localeSource,adoptionSource,preferencesSource]=await Promise.all([
  readFile(new URL("./locales.mjs",import.meta.url),"utf8"),
  readFile(new URL("./adoption.mjs",import.meta.url),"utf8"),
  readFile(new URL("./preferences.mjs",import.meta.url),"utf8")
 ]);
 plan.files.push(
  {path:".domislink/sdk/locales.mjs",content:localeSource},
  {path:".domislink/sdk/adoption.mjs",content:adoptionSource},
  {path:".domislink/sdk/preferences.mjs",content:preferencesSource},
  {path:".domislink/sdk/runtime.mjs",content:`import {createAdoptionEngine} from "./adoption.mjs";\nimport {createPreferenceController} from "./preferences.mjs";\nexport const adoptionEngine=createAdoptionEngine(${JSON.stringify(plan.adoption)});\nexport function connectPreferenceStore({readPreferences,writePreferences,updatePreferences,context={}}={}){return createPreferenceController({adoptionEngine,readPreferences,writePreferences,updatePreferences,context});}\n`}
 );
 if(dryRun)return {...plan,dryRun:true,written:[]};
 // Never overwrite existing integration or runtime files: manual review is required.
 for(const file of plan.files){
  const location=join(target,file.path);
  await mkdir(join(location,".."),{recursive:true});
  await writeFile(location,file.content,{flag:"wx",mode:0o600});
 }
 return {...plan,dryRun:false,written:plan.files.map(file=>file.path)};
}
export async function inspectExisting(root){
 const content=await readFile(join(resolve(root),".domislink/integrations.json"),"utf8");
 return assessIntegrationManifest(JSON.parse(content));
}
