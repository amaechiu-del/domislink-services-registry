function localeSelection(value,allowed){
 if(typeof value!=="string"||!value.trim())throw new TypeError("Locale preference must be a supported or planned language tag");
 let canonical;
 try{canonical=Intl.getCanonicalLocales(value.trim())[0]}catch{throw new TypeError("Invalid BCP 47 locale preference")}
 const exact=allowed.find(tag=>tag.toLowerCase()===canonical.toLowerCase());
 if(exact)return exact;
 const language=new Intl.Locale(canonical).language;
 const base=allowed.find(tag=>new Intl.Locale(tag).language===language);
 if(base)return base;
 throw new RangeError("Locale preference is not enabled for this app");
}

/**
 * Bind shared adoption to an app's existing account/profile persistence.
 * The host controls storage, account scoping, synchronization and consent.
 * A planned locale is a valid saved preference; until its reviewed bundle is
 * supported by this app, the resolver reports the default locale as active.
 */
export function createPreferenceController({adoptionEngine,readPreferences,writePreferences,context={}}={}){
 if(!adoptionEngine?.resolve||!adoptionEngine?.config)throw new TypeError("Adoption engine required");
 if(typeof readPreferences!=="function"||typeof writePreferences!=="function")throw new TypeError("Existing profile read/write adapters required");
 const config=adoptionEngine.config;
 async function currentContext(){
  return typeof context==="function"?(await context())||{}:context||{};
 }
 async function currentPreferences(){
  const value=await readPreferences();
  if(value==null)return {};
  if(typeof value!=="object"||Array.isArray(value))throw new TypeError("Stored preferences must be an object");
  return value;
 }
 return Object.freeze({
  async get(){
   const [stored,ctx]=await Promise.all([currentPreferences(),currentContext()]);
   const userPreferences={...(ctx.userPreferences||{}),...stored};
   return adoptionEngine.resolve({...ctx,userPreferences});
  },
  async set(changes={}){
   if(!changes||typeof changes!=="object"||Array.isArray(changes))throw new TypeError("Preference changes must be an object");
   const keys=Object.keys(changes);
   if(!keys.length||keys.some(key=>!["locale","currency"].includes(key)))throw new TypeError("Only locale and currency preferences can be changed");
   const existing=await currentPreferences(),next={...existing};
   if(Object.hasOwn(changes,"locale")){
    if(changes.locale===null)delete next.locale;
    else next.locale=localeSelection(changes.locale,config.preferenceLocales||config.supportedLocales);
   }
   if(Object.hasOwn(changes,"currency")){
    if(changes.currency===null)delete next.currency;
    else{
     if(typeof changes.currency!=="string")throw new TypeError("Currency preference must be an ISO currency code");
     const code=changes.currency.toUpperCase();
     if(!config.supportedCurrencies.includes(code))throw new RangeError("Currency preference is not enabled for this app");
     next.currency=code;
    }
   }
   await writePreferences(next);
   const ctx=await currentContext();
   const userPreferences={...(ctx.userPreferences||{}),...next};
   return adoptionEngine.resolve({...ctx,userPreferences});
  },
  async clear(){
   await writePreferences({});
   const ctx=await currentContext();
   return adoptionEngine.resolve({...ctx,userPreferences:{}});
  }
 });
}
