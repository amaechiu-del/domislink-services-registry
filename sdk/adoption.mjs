import {resolveLocale,localeDirection,formatCurrencyMinor} from "./locales.mjs";

function localeRegion(value){
 if(typeof value!=="string")return null;
 try{return new Intl.Locale(value).region||null}catch{return null}
}
function localeTag(value){
 if(typeof value!=="string"||!value.trim())throw new TypeError("Locale must be a valid BCP 47 tag");
 try{return Intl.getCanonicalLocales(value.trim())[0]}catch{throw new TypeError("Locale must be a valid BCP 47 tag")}
}
function localeList(values){
 if(!Array.isArray(values))throw new TypeError("Locale list must be an array");
 return [...new Set(values.map(localeTag))];
}
function currency(value){
 if(typeof value!=="string"||!/^[A-Z]{3}$/.test(value))throw new TypeError("Currency must be a three-letter ISO code");
 try{new Intl.NumberFormat("en",{style:"currency",currency:value})}catch{throw new TypeError("Unsupported ISO currency code")}
 return value;
}
function currencies(values){
 if(!Array.isArray(values)||!values.length)throw new TypeError("At least one supported currency is required");
 return [...new Set(values.map(currency))];
}

/**
 * Build the shared language/currency adoption resolver for a DomisLink app.
 * Planned locales may be saved as preferences, but only supported locales
 * with reviewed bundles can become the active UI locale.
 * Region-to-currency rules are supplied by the app/tenant and never inferred
 * from IP address or geolocation. Explicit user preferences take precedence.
 */
export function createAdoptionEngine({
 supportedLocales=["en"],
 defaultLocale="en",
 plannedLocales=[],
 supportedCurrencies=["NGN"],
 defaultCurrency="NGN",
 regionCurrencyMap={}
}={}){
 const locales=localeList(supportedLocales);
 const plans=localeList(plannedLocales);
 const preferenceLocales=[...new Set([...locales,...plans])];
 if(!locales.length||!locales.includes(localeTag(defaultLocale)))throw new TypeError("Default locale must be supported");
 const normalizedDefault=localeTag(defaultLocale);
 const supported=currencies(supportedCurrencies),fallbackCurrency=currency(defaultCurrency);
 if(!supported.includes(fallbackCurrency))throw new TypeError("Default currency must be supported");
 if(!regionCurrencyMap||typeof regionCurrencyMap!=="object"||Array.isArray(regionCurrencyMap))throw new TypeError("Region currency map must be an object");
 const regional={};
 for(const [region,code] of Object.entries(regionCurrencyMap)){
  if(!/^[A-Z]{2}$/.test(region))throw new TypeError("Region keys must be two-letter region codes");
  const value=currency(code);
  if(!supported.includes(value))throw new TypeError("Region currency must be supported by this app");
  regional[region]=value;
 }
 return Object.freeze({
  config:Object.freeze({supportedLocales:Object.freeze(locales),defaultLocale:normalizedDefault,plannedLocales:Object.freeze(plans),preferenceLocales:Object.freeze(preferenceLocales),supportedCurrencies:Object.freeze(supported),defaultCurrency:fallbackCurrency,regionCurrencyMap:Object.freeze({...regional})}),
  resolve({userPreferences={},tenantSettings={},appSettings={},routeLocale,acceptLanguage,region}={}){
   const explicitLocale=userPreferences.locale||tenantSettings.locale||appSettings.locale;
   const savedLocale=userPreferences.locale?localeTag(userPreferences.locale):null;
   const savedLocaleIsReviewed=savedLocale?locales.some(tag=>tag.toLowerCase()===savedLocale.toLowerCase()):false;
   const locale=savedLocale&&!savedLocaleIsReviewed
    ? normalizedDefault
    : resolveLocale({preferredLocale:explicitLocale,routeLocale,acceptLanguage,supportedLocales:locales,defaultLocale:normalizedDefault});
   const localeStatus=savedLocale&&!savedLocaleIsReviewed?"saved-preference-fallback":"available";
   const explicitCurrency=userPreferences.currency||tenantSettings.currency||appSettings.currency;
   let selectedCurrency,source,selectedRegion=null;
   if(explicitCurrency){
    const code=currency(explicitCurrency);
    if(!supported.includes(code))throw new RangeError("Requested currency is not enabled for this app");
    selectedCurrency=code;
    source=userPreferences.currency?"user":tenantSettings.currency?"tenant":"app";
   }else{
    const candidateRegion=(typeof region==="string"?region.toUpperCase():null)||localeRegion(explicitLocale)||localeRegion(routeLocale)||localeRegion(parseFirstLanguage(acceptLanguage));
    if(candidateRegion&&regional[candidateRegion]){
     selectedRegion=candidateRegion;selectedCurrency=regional[candidateRegion];source="region-policy";
    }else{
     selectedCurrency=fallbackCurrency;source="app-default";
    }
   }
   return Object.freeze({locale,preferredLocale:savedLocale||null,localeStatus,direction:localeDirection(locale),currency:selectedCurrency,currencySource:source,region:selectedRegion});
  },
  formatCurrency(amountMinor,selection){
   return formatCurrencyMinor(amountMinor,{currency:selection.currency,locale:selection.locale});
  }
 });
}
function parseFirstLanguage(header){
 if(typeof header!=="string")return null;
 for(const item of header.split(",").slice(0,40)){
  const tag=item.trim().split(";")[0];
  try{if(tag&&tag!=="*")return new Intl.Locale(tag).toString()}catch{}
 }
 return null;
}
