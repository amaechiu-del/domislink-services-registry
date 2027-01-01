import {createRemoteJWKSet,jwtVerify} from 'jose';
export const REGISTRY_AUDIENCE='domislink-central-services-registry';
const productionIssuer='https://sso.domislink.com';
const stagingIssuers=new Set(['https://sso-staging.domislink.com','https://domislink-sso-registry-staging.amaechi-u.workers.dev']);
const serviceId=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(value);
const clientId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{2,128}$/.test(value);
const serviceSubject=value=>typeof value==='string'&&/^service:[A-Za-z0-9._:-]{1,180}$/.test(value);
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const exactKeys=(row,fields)=>row&&typeof row==='object'&&!Array.isArray(row)&&Object.keys(row).sort().join(',')===fields.sort().join(',');
export function registryAuthConfig(env){
 const mode=env.APP_ENV??'production',issuer=env.SSO_ISSUER;
 if(!['production','staging'].includes(mode)||env.REGISTRY_AUDIENCE!==REGISTRY_AUDIENCE)return null;
 if(mode==='production'?issuer!==productionIssuer:!stagingIssuers.has(issuer))return null;
 if(env.SSO_JWKS_URL!==issuer+'/oauth/jwks')return null;
 return {issuer,audience:REGISTRY_AUDIENCE,jwks:issuer+'/oauth/jwks'};
}
export function serviceReadClients(env){
 if(env.REGISTRY_SERVICE_READ_ENABLED!=='true'||typeof env.REGISTRY_SERVICE_READ_CLIENTS_JSON!=='string'||env.REGISTRY_SERVICE_READ_CLIENTS_JSON.length>32768)return null;
 let rows;try{rows=JSON.parse(env.REGISTRY_SERVICE_READ_CLIENTS_JSON)}catch{return null}
 if(!Array.isArray(rows)||rows.length<1||rows.length>100)return null;
 const clients=new Map(),subjects=new Set();
 for(const row of rows){
  if(!exactKeys(row,['clientId','subject','allowedServices'])||!clientId(row.clientId)||!serviceSubject(row.subject)||clients.has(row.clientId)||subjects.has(row.subject)||!Array.isArray(row.allowedServices)||row.allowedServices.length<1||row.allowedServices.length>60||!row.allowedServices.every(serviceId)||new Set(row.allowedServices).size!==row.allowedServices.length)return null;
  clients.set(row.clientId,{subject:row.subject,allowedServices:[...row.allowedServices]});subjects.add(row.subject);
 }
 return clients;
}
const cache=new Map();
function remoteKeys(config){
 let keys=cache.get(config.jwks);
 if(!keys){keys=createRemoteJWKSet(new URL(config.jwks),{timeoutDuration:5000,cooldownDuration:30000});cache.set(config.jwks,keys)}
 return keys;
}
function boundedTimes(p,seconds){
 const now=Math.floor(Date.now()/1000);
 return Number.isSafeInteger(p.exp)&&Number.isSafeInteger(p.nbf)&&Number.isSafeInteger(p.iat)&&p.exp-p.nbf===seconds&&p.nbf<=now&&p.iat>=p.nbf&&p.iat<=p.nbf+5&&p.iat<=now&&p.exp>now;
}
export function requireAdmin(actor){return actor?.kind==='operator'&&actor.roles.includes('domislink:services:admin')&&actor.scopes.includes('services:write')}
export function requireReader(actor){return actor?.kind==='service'||requireAdmin(actor)||actor?.kind==='operator'&&actor.scopes.includes('services:read')}
export async function authenticate(request,env,keyResolver=remoteKeys){
 const header=request.headers.get('authorization')||'';
 if(!header.startsWith('Bearer ')||header.length>16384)return null;
 const token=header.slice(7);
 // Never reinterpret browser opaque access tokens or unverified ID-token claims.
 if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return null;
 const config=registryAuthConfig(env);if(!config)return null;
 try{
  const {payload:p,protectedHeader:h}=await jwtVerify(token,keyResolver(config),{issuer:config.issuer,audience:config.audience,algorithms:['RS256'],requiredClaims:['sub','exp','nbf','iat','jti']});
  if(p.aud!==config.audience||typeof p.sub!=='string'||!p.sub.trim()||p.sub.length>255)return null;
  if(p.token_use==='service'){
   const approved=serviceReadClients(env)?.get(p.client_id);
   if(!approved||!clientId(p.client_id)||!serviceSubject(p.sub)||approved.subject!==p.sub||p.scope!=='services:read'||!boundedTimes(p,300)||!uuid(p.jti)||h.typ!=='JWT'||Object.hasOwn(p,'roles')||Object.hasOwn(p,'permissions'))return null;
   return {kind:'service',sub:p.sub,allowedServices:approved.allowedServices};
  }
  // This older separately issued 900s signed operator format is not ordinary SSO sign-in.
  // It remains disabled until the actual existing Registry-specific issuance contract is reviewed.
  if(env.REGISTRY_LEGACY_OPERATOR_ENABLED!=='true'||p.token_use!==undefined||p.sub.startsWith('service:')||!boundedTimes(p,900)||typeof p.jti!=='string'||!p.jti.trim()||p.jti.length>255)return null;
  if(typeof p.scope!=='string'||p.scope.length>256)return null;
  const scopes=p.scope.split(' ').filter(Boolean),roles=p.roles??[];
  if(!Array.isArray(roles)||roles.length>20||!roles.every(x=>typeof x==='string'&&x.length<=120))return null;
  return {kind:'operator',sub:p.sub,roles,scopes};
 }catch{return null}
}
