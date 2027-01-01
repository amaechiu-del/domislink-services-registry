export const FIRST_WAVE_LOCALES=Object.freeze(["en","fr","es","de","la","ru","el","tr","hi","sw","ar"]);
const RTL_SCRIPTS=new Set(["Adlm","Arab","Armi","Avst","Chrs","Elym","Hatr","Hebr","Khar","Lydi","Mand","Mani","Mend","Nkoo","Palm","Phli","Phnx","Prti","Rohg","Samr","Sarb","Sogd","Sogo","Syrc","Thaa","Yezi"]);
function canonicalLocale(value){
 if(typeof value!=="string"||!value.trim())return null;
 try{return Intl.getCanonicalLocales(value.trim())[0]||null}catch{return null}
}
function uniqueLocales(values,{allowEmpty=false}={}){
 if(!Array.isArray(values)||values.length>10000||(!allowEmpty&&values.length<1))throw new TypeError("Provide up to 10000 valid locale tags");
 const result=[];
 for(const value of values){const locale=canonicalLocale(value);if(!locale)throw new TypeError("Invalid BCP 47 locale tag");if(!result.includes(locale))result.push(locale)}
 return result;
}
export function createLocaleManifest({defaultLocale="en",supportedLocales=["en"],plannedLocales=FIRST_WAVE_LOCALES}={}){
 const supported=uniqueLocales(supportedLocales),planned=uniqueLocales(plannedLocales,{allowEmpty:true}),fallback=canonicalLocale(defaultLocale);
 if(!fallback||!supported.includes(fallback))throw new TypeError("Default locale must be supported");
 return {schemaVersion:1,defaultLocale:fallback,supportedLocales:supported,plannedLocales:planned,negotiationOrder:["user-preference","route","accept-language","default"],direction:"locale-script",bundlePolicy:"app-owned-versioned-messages"};
}
export function parseAcceptLanguage(header){
 if(typeof header!=="string")return [];
 return header.split(",").slice(0,40).map((item,index)=>{
  const [raw,...params]=item.trim().split(";");const locale=raw==="*"?null:canonicalLocale(raw);
  const qparam=params.find(p=>/^\s*q\s*=/i.test(p));const q=qparam?Number(qparam.split("=")[1]):1;
  return {locale,q,index};
 }).filter(x=>x.locale&&Number.isFinite(x.q)&&x.q>0&&x.q<=1).sort((a,b)=>b.q-a.q||a.index-b.index).map(x=>x.locale);
}
/** Match reviewed/planned language variants without changing writing systems. */
export function matchSupportedLocale(candidate,supported){
 const exact=canonicalLocale(candidate);if(!exact)return null;
 if(supported.includes(exact))return exact;
 const requested=new Intl.Locale(exact),script=requested.maximize().script;
 // Likely-subtag expansion must not turn an undetermined language into
 // a guessed language: only the script is inferred for compatibility.
 if(requested.language==="und"||!script)return null;
 const compatible=supported.filter(tag=>{
  const normalized=new Intl.Locale(tag);
  return normalized.language===requested.language&&normalized.maximize().script===script;
 });
 return compatible.find(tag=>tag===requested.language)||compatible.find(tag=>tag===`${requested.language}-${script}`)||compatible[0]||null;
}
export function resolveLocale({preferredLocale,routeLocale,acceptLanguage,supportedLocales=["en"],defaultLocale="en"}={}){
 const supported=uniqueLocales(supportedLocales),fallback=canonicalLocale(defaultLocale);
 if(!fallback||!supported.includes(fallback))throw new TypeError("Default locale must be supported");
 const candidates=[preferredLocale,routeLocale,...parseAcceptLanguage(acceptLanguage)];
 for(const candidate of candidates){const match=matchSupportedLocale(candidate,supported);if(match)return match}
 return fallback;
}
export function localeDirection(locale){
 const canonical=canonicalLocale(locale);if(!canonical)return "ltr";
 const script=new Intl.Locale(canonical).maximize().script;
 return RTL_SCRIPTS.has(script)?"rtl":"ltr";
}
export function applyLocale(document,locale){
 if(!document?.documentElement)throw new TypeError("Document root required");
 const canonical=canonicalLocale(locale);if(!canonical)throw new TypeError("Invalid locale");
 document.documentElement.lang=canonical;
 document.documentElement.dir=localeDirection(canonical);
 return canonical;
}
function lookup(messages,key){
 return String(key).split(".").reduce((node,part)=>node&&typeof node==="object"&&Object.hasOwn(node,part)?node[part]:undefined,messages);
}
export function createTranslator({messages={},fallbackMessages={}}={}){
 return (key,values={})=>{
  const value=lookup(messages,key)??lookup(fallbackMessages,key);
  if(typeof value!=="string")return String(key);
  const vars=values&&typeof values==="object"?values:{};
  return value.replace(/\{([\w.-]+)\}/g,(_,name)=>Object.hasOwn(vars,name)?String(vars[name]):`{${name}}`);
 };
}
export function formatCurrencyMinor(amountMinor,{currency,locale="en"}={}){
 if(!Number.isSafeInteger(amountMinor))throw new TypeError("Amount must be an integer number of minor units");
 if(typeof currency!=="string"||!/^[A-Z]{3}$/.test(currency))throw new TypeError("Currency must be a three-letter ISO code");
 const formatter=new Intl.NumberFormat(locale,{style:"currency",currency});
 const {maximumFractionDigits:fractionDigits,locale:resolvedLocale,numberingSystem}=formatter.resolvedOptions();
 if(!fractionDigits)return formatter.format(amountMinor);
 // Divide integer minor units exactly, never through a binary fractional Number.
 // Format the signed whole part with Intl to retain currency placement, grouping,
 // signs and bidi marks. Replace only the fraction with its localised exact digits.
 const minor=BigInt(amountMinor),scale=10n**BigInt(fractionDigits);
 const whole=minor/scale,remainder=minor%scale;
 const signedWhole=whole===0n&&(minor<0n||Object.is(amountMinor,-0))?-0:whole;
 const fraction=new Intl.NumberFormat(resolvedLocale,{numberingSystem,useGrouping:false,minimumIntegerDigits:fractionDigits,maximumFractionDigits:0}).format(remainder<0n?-remainder:remainder);
 return formatter.formatToParts(signedWhole).map(part=>part.type==="fraction"?fraction:part.value).join("");
}
