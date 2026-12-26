import {routeAccountedZeroCost} from './ai-usage-accounting.mjs';
import {retrieveIntelligence} from './intelligence-bank.mjs';
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const bytes=new TextEncoder();
async function authenticated(request,secret){
 if(typeof secret!=='string'||secret.length<32||secret.length>256)return false;
 const supplied=request.headers.get('authorization')??'';
 if(!supplied.startsWith('Bearer ')||supplied.length>263)return false;
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(s)));
 const [a,b]=await Promise.all([hash(supplied.slice(7)),hash(secret)]);
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
async function boundedJson(request){
 const r=request.body?.getReader();if(!r)throw Error('body required');
 let total=0;const chunks=[];
 try{for(;;){const {done,value}=await r.read();if(done)break;total+=value.byteLength;if(total>12000){await r.cancel();throw Error('oversize');}chunks.push(value);}}finally{r.releaseLock();}
 const data=new Uint8Array(total);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
}
function validProposal(p){
 return exact(p,['headline','summary','about','features'])&&text(p.headline,100)&&text(p.summary,600)&&text(p.about,1600)&&Array.isArray(p.features)&&p.features.length<=6&&p.features.every(f=>exact(f,['title','description'])&&text(f.title,100)&&typeof f.description==='string'&&f.description.length<=400)&&!/<[^>]*>|(?:https?:\/\/|javascript:|data:|mailto:)/i.test(JSON.stringify(p));
}
function validRequest(v,issuer){
 return exact(v,['schema','application','operationId','actor','mission','policy'])&&v.schema==='domislink.builder-layout-request.v1'&&v.application==='builder'&&uuid.test(v.operationId??'')&&exact(v.actor,['issuer','subject'])&&typeof issuer==='string'&&issuer.startsWith('https://')&&v.actor.issuer===issuer&&text(v.actor.subject,256)&&exact(v.mission,['title','description','language','theme'])&&text(v.mission.title,100)&&text(v.mission.description,2000)&&['en','fr','es','de','pt','ar','sw'].includes(v.mission.language)&&['dark','light','ocean','forest','rose'].includes(v.mission.theme)&&exact(v.policy,['maxExternalCostMicros','allowExternalProviders'])&&v.policy.maxExternalCostMicros===0&&v.policy.allowExternalProviders===false;
}

// The bank query is shared-only until an authoritative tenant-grant resolver exists.
async function sharedProposal(db,mission,now){
 const hash=await crypto.subtle.digest('SHA-256',bytes.encode(JSON.stringify([mission.title,mission.description,mission.language,mission.theme])));
 const key='builder-layout:'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
 const r=await db.prepare("SELECT lookup_key,version,language,visibility,status,license_approved,provenance,review_until,value_json FROM intelligence_bank WHERE tenant_id IS NULL AND visibility='shared' AND bank='templates' AND lookup_key=? AND version='v1' AND language=? LIMIT 1").bind(key,mission.language).all();
 if(r.success===false||!Array.isArray(r.results))throw Error('bank unavailable');
 const records=r.results.map(x=>({tenantId:null,bank:'templates',key:x.lookup_key,version:x.version,language:x.language,visibility:x.visibility,status:x.status,licenseApproved:x.license_approved===1,provenance:x.provenance,reviewUntil:x.review_until,value:JSON.parse(x.value_json)}));
 const candidate=retrieveIntelligence(records,{tenantId:'builder-shared-only',bank:'templates',key,version:'v1',language:mission.language},now())[0]?.value;
 return validProposal(candidate)?{status:'success',value:candidate}:{status:'miss'};
}
export async function handleBuilderLayoutAccounting(request,env,now=Date.now){
 if(env.CENTRAL_BUILDER_LAYOUT_ENABLED!=='true'||!env.DB)return reply({error:'unavailable'},503);
 const url=new URL(request.url);
 if(url.origin!=='https://central-ai-accounting.internal'||url.pathname!=='/v1/internal/builder/layout'||request.method!=='POST'||!await authenticated(request,env.STUDIO_LAYOUT_ACCOUNTING_TOKEN))return reply({error:'forbidden'},403);
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'json-required'},415);
 let input;try{input=await boundedJson(request);if(!validRequest(input,env.BUILDER_LAYOUT_SSO_ISSUER))throw Error('invalid');}catch{return reply({error:'invalid-request'},400);}
 const providers=[{id:'builder-bank',kind:'validated-banks',enabled:true,authorized:true,externalCostMicros:0},{id:'builder-rules',kind:'deterministic-rules',enabled:true,authorized:true,externalCostMicros:0}];
 const handlers={'builder-bank':async m=>sharedProposal(env.DB,m,now),'builder-rules':async m=>{
  const p={headline:m.title.trim(),summary:m.description.trim().slice(0,600),about:m.description.trim().slice(0,1600),features:[]};
  return validProposal(p)?{status:'success',value:p}:{status:'miss'};
 }};
 try{
  const result=await routeAccountedZeroCost({db:env.DB,appId:'builder',operationId:input.operationId,providers,handlers,request:input.mission,now});
  if(result.status!=='success')return reply({error:'unavailable'},result.status==='duplicate'?409:503);
  return reply({schema:'domislink.builder-layout-response.v1',operationId:input.operationId,authorizedExternalCostMicros:0,accountingStatus:'recorded',source:result.providerId==='builder-bank'?'validated-banks':'deterministic-rules',proposal:result.value});
 }catch{return reply({error:'unavailable'},503);}
}
