const FALLBACK_CODES=new Set(["quota_exhausted","rate_limited","unavailable","billing_required"]);
const DATA_CLASSES=new Set(["public","internal","sensitive","restricted"]);
function normalizeEngine(engine,index){
 if(!engine||typeof engine!=="object"||Array.isArray(engine))throw new TypeError("Engine configuration must be an object");
 if(typeof engine.id!=="string"||!/^[a-z][a-z0-9-]{1,63}$/.test(engine.id))throw new TypeError("Invalid AI engine ID");
 if(typeof engine.provider!=="string"||!engine.provider.trim())throw new TypeError("AI provider name required");
 if(engine.freeTier!==true||engine.paidBillingEnabled!==false)throw new TypeError("Free pool engines must explicitly disable paid billing");
 if(!Array.isArray(engine.tasks)||!engine.tasks.length||engine.tasks.some(value=>typeof value!=="string"||!value.trim()))throw new TypeError("Each engine needs explicit supported tasks");
 const list=(value,name,{optional=false}={})=>{
  if(value===undefined&&optional)return [];
  if(!Array.isArray(value)||value.some(item=>typeof item!=="string"||!item.trim()))throw new TypeError(name+" must be an array of strings");
  return [...new Set(value.map(item=>item.trim()))];
 };
 const dataClasses=list(engine.dataClasses,"dataClasses");
 if(!dataClasses.length||dataClasses.some(item=>!DATA_CLASSES.has(item)))throw new TypeError("Each engine needs valid dataClasses");
 const locales=list(engine.locales,"locales");
 for(const locale of locales){try{if(Intl.getCanonicalLocales(locale).length!==1)throw new Error()}catch{throw new TypeError("Invalid supported locale: "+locale)}}
 const regions=list(engine.regions,"regions");
 if(regions.some(region=>region!=="*"&&!/^[A-Z]{2}$/.test(region)))throw new TypeError("Regions must be ISO alpha-2 codes or *");
 return Object.freeze({id:engine.id,provider:engine.provider.trim(),priority:Number.isFinite(engine.priority)?engine.priority:index,freeTier:true,paidBillingEnabled:false,tasks:Object.freeze(list(engine.tasks,"tasks")),locales:Object.freeze(locales),regions:Object.freeze(regions),dataClasses:Object.freeze(dataClasses)});
}
function compatible(engine,{task,locale,region,dataClass}){
 if(!engine.tasks.includes(task)||!engine.dataClasses.includes(dataClass))return false;
 if(engine.locales.length&&locale&&!engine.locales.some(tag=>tag.toLowerCase()===locale.toLowerCase()||new Intl.Locale(tag).language===new Intl.Locale(locale).language))return false;
 if(engine.regions.length&&!engine.regions.includes("*")&&(!region||!engine.regions.includes(region.toUpperCase())))return false;
 return true;
}
function classify(error){
 const code=error?.code;
 return FALLBACK_CODES.has(code)?code:null;
}
function retryDelay(error,fallback){
 const value=Number(error?.retryAfterMs);
 return Number.isFinite(value)&&value>=0?Math.min(value,24*60*60*1000):fallback;
}
export class AiPoolExhaustedError extends Error{
 constructor({task,attemptedEngines,nextResetAt,reason}){
  super("No eligible free AI engine is currently available");
  this.name="AiPoolExhaustedError";
  this.code="AI_POOL_EXHAUSTED";
  this.task=task;
  this.attemptedEngines=attemptedEngines;
  this.nextResetAt=nextResetAt??null;
  this.reason=reason;
 }
}

/**
 * Route a task across up to ten explicitly free engines. Provider adapters and
 * credentials remain app-owned; this router never creates accounts or enables
 * paid billing. Adapters throw errors with a normalized code and optional
 * retryAfterMs when falling back is safe.
 */
export function createFreeAiPool({engines=[],invoke,now=()=>Date.now(),cooldownMs=60_000,quotaCooldownMs=86_400_000,onEvent=()=>{},stateStore}={}){
 if(!Array.isArray(engines)||engines.length<1||engines.length>10)throw new TypeError("Configure between one and ten free AI engines");
 if(typeof invoke!=="function")throw new TypeError("Provider invocation adapter required");
 if(typeof now!=="function"||typeof onEvent!=="function")throw new TypeError("Clock and event observer must be functions");
 if(stateStore!==undefined&&(!stateStore||typeof stateStore.get!=="function"||typeof stateStore.put!=="function"))throw new TypeError("Persistent state store must provide get and put methods");
 if(!Number.isSafeInteger(cooldownMs)||cooldownMs<0||!Number.isSafeInteger(quotaCooldownMs)||quotaCooldownMs<0)throw new TypeError("Cooldowns must be non-negative integers");
 const normalized=engines.map(normalizeEngine);
 if(new Set(normalized.map(item=>item.id)).size!==normalized.length)throw new TypeError("AI engine IDs must be unique");
 normalized.sort((a,b)=>a.priority-b.priority);
 const state=new Map(normalized.map(engine=>[engine.id,{blockedUntil:0,manualHold:false,lastCode:null}]));
 const emit=event=>{try{const result=onEvent(Object.freeze(event));if(result&&typeof result.catch==="function")result.catch(()=>{});}catch{}};
 const readState=async engine=>{
  if(!stateStore)return state.get(engine.id);
  const saved=await stateStore.get(engine.id);
  if(saved===null||saved===undefined)return state.get(engine.id);
  if(typeof saved!=="object"||typeof saved.manualHold!=="boolean"||typeof saved.lastCode!=="string"||!(typeof saved.blockedUntil==="number"||saved.blockedUntil===null))throw new TypeError("Malformed persisted AI engine state");
  const value={blockedUntil:saved.blockedUntil??0,manualHold:saved.manualHold,lastCode:saved.lastCode};
  state.set(engine.id,value);return value;
 };
 const writeState=async(engine,value)=>{
  state.set(engine.id,value);
  if(stateStore)await stateStore.put(engine.id,Object.freeze({...value,blockedUntil:Number.isFinite(value.blockedUntil)?value.blockedUntil:null}));
 };
 return Object.freeze({
  engines:Object.freeze(normalized),
  async status(){
   const time=now();
   return Promise.all(normalized.map(async engine=>{
    const item=await readState(engine);
    return Object.freeze({id:engine.id,provider:engine.provider,available:!item.manualHold&&item.blockedUntil<=time,blockedUntil:Number.isFinite(item.blockedUntil)&&item.blockedUntil>0?item.blockedUntil:null,manualHold:item.manualHold,lastCode:item.lastCode});
   }));
  },
  async run({task,input,locale,region,dataClass="public",requestId,signal}={}){
   if(typeof task!=="string"||!task.trim())throw new TypeError("AI task required");
   if(!DATA_CLASSES.has(dataClass))throw new TypeError("Invalid data classification");
   if(locale){try{if(Intl.getCanonicalLocales(locale).length!==1)throw new Error()}catch{throw new TypeError("Invalid request locale")}}
   if(region&&typeof region==="string"&&!/^[A-Za-z]{2}$/.test(region))throw new TypeError("Region must be an ISO alpha-2 code");
   const context={task:task.trim(),locale,region:region?.toUpperCase(),dataClass};
   const candidates=normalized.filter(engine=>compatible(engine,context));
   const attempted=[],resets=[];
   if(!candidates.length)throw new AiPoolExhaustedError({task:context.task,attemptedEngines:attempted,reason:"no-compatible-free-engine"});
   for(const engine of candidates){
    const current=await readState(engine),time=now();
    if(current.manualHold){attempted.push(engine.id);continue;}
    if(current.blockedUntil>time){attempted.push(engine.id);resets.push(current.blockedUntil);continue;}
    attempted.push(engine.id);
    emit({type:"engine-attempt",engineId:engine.id,provider:engine.provider,task:context.task});
    try{
     const result=await invoke(engine,{...context,input,requestId,signal});
     await writeState(engine,{blockedUntil:0,manualHold:false,lastCode:null});
     emit({type:"engine-success",engineId:engine.id,provider:engine.provider,task:context.task,fallbackCount:attempted.length-1});
     return Object.freeze({result,engineId:engine.id,provider:engine.provider,fallbackCount:attempted.length-1,attemptedEngines:Object.freeze([...attempted])});
    }catch(error){
     const code=classify(error);
     if(!code)throw error;
     const defaultDelay=code==="quota_exhausted"?quotaCooldownMs:cooldownMs;
     const blockedUntil=code==="billing_required"?Number.POSITIVE_INFINITY:time+retryDelay(error,defaultDelay);
     await writeState(engine,{blockedUntil,manualHold:code==="billing_required",lastCode:code});
     if(Number.isFinite(blockedUntil))resets.push(blockedUntil);
     emit({type:"engine-fallback",engineId:engine.id,provider:engine.provider,task:context.task,reason:code,retryAt:Number.isFinite(blockedUntil)?blockedUntil:null});
    }
   }
   const nextResetAt=resets.length?Math.min(...resets):null;
   const reason=candidates.every(engine=>{const item=state.get(engine.id);return item.manualHold})?"free-engines-require-billing":"free-engines-exhausted";
   emit({type:"pool-exhausted",task:context.task,attemptedEngines:[...attempted],nextResetAt,reason});
   throw new AiPoolExhaustedError({task:context.task,attemptedEngines:Object.freeze([...attempted]),nextResetAt,reason});
  }
 });
}
