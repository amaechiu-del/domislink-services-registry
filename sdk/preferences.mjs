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
 * Bind shared adoption to an app's existing, authenticated profile persistence.
 * The host owns account/tenant scoping. Recreate the controller and adapters
 * when that identity changes. For cross-tab/device writes, provide a
 * transactional updatePreferences(transform) adapter returning the committed
 * profile snapshot; transform is synchronous and side-effect free.
 */
export function createPreferenceController({adoptionEngine,readPreferences,writePreferences,updatePreferences,context={}}={}){
 if(!adoptionEngine?.resolve||!adoptionEngine?.config)throw new TypeError("Adoption engine required");
 if(typeof readPreferences!=="function"||(typeof writePreferences!=="function"&&typeof updatePreferences!=="function")||
    (updatePreferences!=null&&typeof updatePreferences!=="function"))throw new TypeError("Existing profile read/write adapters required");
 const config=adoptionEngine.config;
 let pending=Promise.resolve();
 function enqueue(operation){
  const task=pending.then(operation);
  pending=task.catch(()=>{});
  return task;
 }
 async function currentContext(){
  const value=typeof context==="function"?await context():context;
  if(value!=null&&(typeof value!=="object"||Array.isArray(value)))throw new TypeError("Preference context must be an object");
  return value||{};
 }
 function profile(value){
  if(value==null)return {};
  if(typeof value!=="object"||Array.isArray(value))throw new TypeError("Stored preferences must be an object");
  return {...value};
 }
 async function currentPreferences(){return profile(await readPreferences())}
 function resolve(stored,ctx){
  // Locale/currency are canonical in the persisted profile, not stale session
  // context. Clearing a managed key must not resurrect its previous value.
  const userPreferences={...(ctx.userPreferences||{}),...stored};
  for(const key of ["locale","currency"])if(!Object.hasOwn(stored,key))delete userPreferences[key];
  return adoptionEngine.resolve({...ctx,userPreferences});
 }
 function normalizedPatch(changes){
  if(!changes||typeof changes!=="object"||Array.isArray(changes))throw new TypeError("Preference changes must be an object");
  const keys=Object.keys(changes);
  if(!keys.length||keys.some(key=>!["locale","currency"].includes(key)))throw new TypeError("Only locale and currency preferences can be changed");
  const patch={};
  if(Object.hasOwn(changes,"locale"))patch.locale=changes.locale===null?null:localeSelection(changes.locale,config.preferenceLocales||config.supportedLocales);
  if(Object.hasOwn(changes,"currency")){
   if(changes.currency===null)patch.currency=null;
   else{
    if(typeof changes.currency!=="string")throw new TypeError("Currency preference must be an ISO currency code");
    const code=changes.currency.toUpperCase();
    if(!config.supportedCurrencies.includes(code))throw new RangeError("Currency preference is not enabled for this app");
    patch.currency=code;
   }
  }
  return patch;
 }
 async function mutate(patch){
  const ctx=await currentContext();
  const transform=stored=>{
   const next=profile(stored);
   for(const [key,value] of Object.entries(patch)){
    if(value===null)delete next[key];else next[key]=value;
   }
   // Validate the resolved candidate before returning it to any write adapter.
   resolve(next,ctx);
   return next;
  };
  if(updatePreferences){
   const committed=await updatePreferences(transform);
   if(committed==null||typeof committed!=="object"||Array.isArray(committed))throw new TypeError("Atomic adapter must return committed preferences");
   return resolve(profile(committed),ctx);
  }
  const next=transform(await currentPreferences());
  await writePreferences(next);
  return resolve(next,ctx);
 }
 return Object.freeze({
  async get(){return enqueue(async()=>resolve(await currentPreferences(),await currentContext()))},
  async set(changes={}){const patch=normalizedPatch(changes);return enqueue(()=>mutate(patch))},
  async clear(){return enqueue(()=>mutate({locale:null,currency:null}))}
 });
}
