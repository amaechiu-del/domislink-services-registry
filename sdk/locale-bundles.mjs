function canonical(value){
 if(typeof value!=="string")return null;
 try{return Intl.getCanonicalLocales(value)[0]||null}catch{return null}
}
function flatten(value,prefix="",result={}){
 if(!value||typeof value!=="object"||Array.isArray(value))throw new TypeError("Message bundles must be nested objects");
 for(const [key,item] of Object.entries(value)){
  if(!key||key.includes("."))throw new TypeError("Message keys must be non-empty path segments without dots");
  const path=prefix?prefix+"."+key:key;
  if(typeof item==="string"){
   if(!item.trim())throw new TypeError("Message strings cannot be empty");
   result[path]=item;
  }else if(item&&typeof item==="object"&&!Array.isArray(item)){
   flatten(item,path,result);
  }else throw new TypeError("Message values must be strings or nested objects");
 }
 return result;
}
function placeholders(text){
 return [...text.matchAll(/\{([\w.-]+)\}/g)].map(match=>match[1]).sort();
}

/**
 * Audit translated messages against the default bundle.
 * Only complete and reviewed translations are returned as supported locales.
 */
export function auditLocaleBundles({defaultLocale="en",plannedLocales=[defaultLocale],bundles={},reviewedLocales=[]}={}){
 const base=canonical(defaultLocale);
 if(!base)throw new TypeError("Valid default BCP 47 locale required");
 if(!bundles||typeof bundles!=="object"||Array.isArray(bundles))throw new TypeError("Bundles must be an object keyed by locale");
 if(!Array.isArray(plannedLocales)||!Array.isArray(reviewedLocales))throw new TypeError("Locale lists must be arrays");
 const normalizedBundles=new Map();
 for(const [tag,messages] of Object.entries(bundles)){
  const locale=canonical(tag);
  if(!locale)throw new TypeError("Invalid bundle locale tag: "+tag);
  if(normalizedBundles.has(locale))throw new TypeError("Duplicate canonical bundle locale: "+locale);
  normalizedBundles.set(locale,flatten(messages));
 }
 const source=normalizedBundles.get(base);
 if(!source||!Object.keys(source).length)throw new TypeError("Default locale bundle is required and cannot be empty");
 const planned=[...new Set([base,...plannedLocales.map(tag=>{
  const locale=canonical(tag);
  if(!locale)throw new TypeError("Invalid planned locale tag");
  return locale;
 })])];
 const reviewed=new Set(reviewedLocales.map(tag=>{
  const locale=canonical(tag);
  if(!locale)throw new TypeError("Invalid reviewed locale tag");
  return locale;
 }));
 const reports=planned.map(locale=>{
  const target=normalizedBundles.get(locale);
  const errors=[];
  if(!target)errors.push("translation bundle missing");
  else{
   for(const key of Object.keys(source))if(!Object.hasOwn(target,key))errors.push("missing message: "+key);
   for(const key of Object.keys(target))if(!Object.hasOwn(source,key))errors.push("unexpected message: "+key);
   for(const key of Object.keys(source)){
    if(!Object.hasOwn(target,key))continue;
    if(JSON.stringify(placeholders(source[key]))!==JSON.stringify(placeholders(target[key])))errors.push("placeholder mismatch: "+key);
   }
  }
  const isDefault=locale===base;
  const isReviewed=isDefault||reviewed.has(locale);
  if(target&&errors.length===0&&!isReviewed)errors.push("translation review required");
  const status=!target?"missing":errors.some(error=>error==="translation review required")?"review-required":errors.length?"incomplete":"available";
  return {locale,status,errors};
 });
 const supportedLocales=reports.filter(row=>row.status==="available").map(row=>row.locale);
 return {defaultLocale:base,plannedLocales:planned,supportedLocales,ready:reports.every(row=>row.status==="available"),locales:reports};
}
