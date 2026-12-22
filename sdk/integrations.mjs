/** Dependency-free shared integration manifest for DomisLink apps. No credentials. */
export const CENTRES=Object.freeze({
 identity:{name:"OneLink",required:true},
 pwa:{name:"PWA Central",required:true},
 registry:{name:"Services Registry",required:true},
 branding:{name:"Branding Centre",required:true},
 audit:{name:"Audit Centre",required:true},
 deployment:{name:"Deployment Centre",required:true},
 payments:{name:"DomisLink Pay",required:true},
 messaging:{name:"Communications Centre",required:false},
 whatsapp:{name:"WhatsApp Command Centre",required:false},
 advertising:{name:"DomisLink AdStudio",required:true},
 analytics:{name:"Analytics Centre",required:false},
 ai:{name:"AI Studio",required:false},
 languages:{name:"Global Language Centre",required:true}
});
const LEGACY_REQUIRED=["identity","pwa","registry","branding","audit","deployment"];
export function createIntegrationManifest({id,repository,origin,enabled=[]}={}){
 if(typeof id!=="string"||!/^[a-z][a-z0-9-]{1,63}$/.test(id))throw new TypeError("Invalid application ID");
 if(typeof repository!=="string"||!/^[-\w.]+\/[-\w.]+$/.test(repository))throw new TypeError("Invalid repository");
 let url;try{url=new URL(origin);}catch{throw new TypeError("Invalid HTTPS origin");}
 if(url.protocol!=="https:"||url.origin!==origin||url.username||url.password)throw new TypeError("Invalid HTTPS origin");
 if(!Array.isArray(enabled)||enabled.some(key=>!Object.hasOwn(CENTRES,key)))throw new TypeError("Unknown central integration");
 const selected=new Set([...Object.keys(CENTRES).filter(k=>CENTRES[k].required),...enabled]);
 return {schemaVersion:2,application:{id,repository,origin},integrations:Object.keys(CENTRES).map(key=>({key,required:CENTRES[key].required,enabled:selected.has(key),state:"unverified"}))};
}
export function assessIntegrationManifest(manifest){
 if(![1,2].includes(manifest?.schemaVersion)||!Array.isArray(manifest.integrations))return {ready:false,upgradeRequired:false,errors:["Invalid manifest"]};
 if(!manifest.integrations.every(row=>row&&typeof row==="object"&&!Array.isArray(row)&&typeof row.key==="string"&&typeof row.enabled==="boolean"&&typeof row.state==="string"))return {ready:false,upgradeRequired:manifest.schemaVersion===1,errors:["Invalid integration entry"]};
 const errors=[];
 const required=manifest.schemaVersion===1?LEGACY_REQUIRED:Object.keys(CENTRES).filter(key=>CENTRES[key].required);
 if(manifest.schemaVersion===1)errors.push("Upgrade manifest to schemaVersion 2 for global Pay, advertising and languages");
 for(const key of Object.keys(CENTRES)){
  const rows=manifest.integrations.filter(x=>x.key===key);
  if(manifest.schemaVersion===1&&!rows.length)continue;
  if(rows.length!==1){errors.push(`Missing or duplicate integration: ${key}`);continue;}
  if(required.includes(key)&&!rows[0].enabled)errors.push(`Required integration disabled: ${key}`);
  else if(rows[0].enabled&&rows[0].state!=="verified")errors.push(`Integration not verified: ${key}`);
 }
 for(const row of manifest.integrations)if(!Object.hasOwn(CENTRES,row.key))errors.push(`Unknown integration: ${row.key}`);
 return {ready:errors.length===0,upgradeRequired:manifest.schemaVersion===1,errors};
}
