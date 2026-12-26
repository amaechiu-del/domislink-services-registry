import {handleBuilderLayoutAccounting} from '../lib/builder-layout-accounting.mjs';
import {runScheduledConstructionReminders} from '../lib/construction-reminder-scheduled.mjs';
import {handleConstructionEvidence} from '../lib/construction-evidence-api.mjs';
import {createDashboardRoute} from '../lib/construction-dashboard-route.mjs';
import {createApplicationGrantResolver} from '../lib/construction-dashboard-grants.mjs';
import {createRemoteJWKSet,jwtVerify} from 'jose';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const invalid=()=>json({error:'Unauthorized'},401);
const allowedId=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(s);
const allowedUrl=s=>s==null||(typeof s==='string'&&s.startsWith('https://')&&(()=>{try{const u=new URL(s);return !u.username&&!u.password&&!u.hash}catch{return false}})());
const roles=payload=>Array.isArray(payload.roles)?payload.roles:[];
const scopes=payload=>typeof payload.scope==='string'?payload.scope.split(' '):[];
const requireAdmin=payload=>roles(payload).includes('domislink:services:admin')&&scopes(payload).includes('services:write');
const requireReader=payload=>requireAdmin(payload)||scopes(payload).includes('services:read');
async function authenticate(request,env){const header=request.headers.get('authorization')||'';if(!header.startsWith('Bearer '))return null;const token=header.slice(7);if(!env.SSO_ISSUER||!env.SSO_JWKS_URL||!env.REGISTRY_AUDIENCE)return null;try{const {payload}=await jwtVerify(token,createRemoteJWKSet(new URL(env.SSO_JWKS_URL)),{issuer:env.SSO_ISSUER,audience:env.REGISTRY_AUDIENCE,algorithms:['RS256','ES256']});return typeof payload.sub==='string'&&payload.sub?payload:null}catch{return null}}
async function audit(db,actor,action,target,detail){await db.prepare('INSERT INTO audit_events (id,actor_sub,action,target_id,detail) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),actor,action,target,JSON.stringify(detail)).run()}
export default {async fetch(request,env){const u=new URL(request.url);if(u.pathname==='/v1/internal/builder/layout')return handleBuilderLayoutAccounting(request,env);if(u.pathname==='/health'&&request.method==='GET')return json({ok:true,service:'domislink-central-services-registry',database:'not checked'});if(!u.pathname.startsWith('/v1/'))return json({error:'Not found'},404);if(!env.DB)return json({error:'Database not configured'},503);const actor=await authenticate(request,env);if(!actor)return invalid();if(u.pathname==='/v1/construction/dashboard'){
 if(env.CONSTRUCTION_DASHBOARD_ENABLED!=='true')return json({error:'Not found'},404);
 const route=createDashboardRoute({db:env.DB,verifyIdentity:async()=>{if(!Number.isFinite(actor.exp)||actor.exp<=Date.now()/1000)throw new Error('Expired or missing expiry');return {subject:actor.sub,scopes:scopes(actor)};},resolveApplicationGrants:createApplicationGrantResolver(env.DB)});
 return route(request);
}
if(u.pathname==='/v1/construction/evidence'){
 if(env.CONSTRUCTION_DASHBOARD_ENABLED!=='true')return json({error:'Not found'},404);
 if(!Number.isFinite(actor.exp)||actor.exp<=Date.now()/1000)return invalid();
 if(!scopes(actor).includes('construction:read'))return json({error:'Forbidden'},403);
 try{
 const appIds=await createApplicationGrantResolver(env.DB)(actor.sub);
 return await handleConstructionEvidence(request,{db:env.DB,identity:{scopes:scopes(actor),appIds},resolveApprovedRepositories:async appId=>{
 const row=await env.DB.prepare('SELECT repository FROM services WHERE id=?').bind(appId).first();
 const repo=row?.repository;
 if(typeof repo!=='string')return [];
 const match=/^(?:https:\/\/github\.com\/)?([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)$/.exec(repo);
 return match?[match[1]]:[];
 }});
 }catch{return json({error:'Evidence unavailable'},503);}
}
if(!requireReader(actor))return json({error:'Forbidden'},403);
try{
if(u.pathname==='/v1/services'&&request.method==='GET'){const r=await env.DB.prepare('SELECT id,name,category,lifecycle,repository,base_url,environment,owner,updated_at FROM services ORDER BY name LIMIT 250').all();return json({services:r.results})}
if(u.pathname==='/v1/services'&&request.method==='POST'){if(!requireAdmin(actor))return json({error:'Forbidden'},403);let body;try{body=await request.json()}catch{return json({error:'Invalid JSON'},400)}if(!allowedId(body?.id)||typeof body.name!=='string'||!body.name.trim()||body.name.length>120||typeof body.category!=='string'||!body.category.trim()||body.category.length>64||!allowedUrl(body.baseUrl)||!['planned','discovery','development','migration','ready','retired'].includes(body.lifecycle||'planned'))return json({error:'Invalid service data'},400);await env.DB.prepare('INSERT INTO services (id,name,category,lifecycle,repository,base_url) VALUES (?,?,?,?,?,?)').bind(body.id,body.name.trim(),body.category.trim(),body.lifecycle||'planned',body.repository||null,body.baseUrl||null).run();await audit(env.DB,actor.sub,'service.created',body.id,{name:body.name});return json({id:body.id},201)}
const match=u.pathname.match(/^\/v1\/services\/([a-z][a-z0-9-]{1,63})$/);if(match&&request.method==='GET'){const row=await env.DB.prepare('SELECT * FROM services WHERE id=?').bind(match[1]).first();return row?json({service:row}):json({error:'Not found'},404)}
if(u.pathname==='/v1/approvals'&&request.method==='GET'){if(!requireAdmin(actor))return json({error:'Forbidden'},403);const r=await env.DB.prepare('SELECT id,service_id,client_id,requested_scopes,state,requested_by,decided_by,created_at,decided_at FROM integration_approvals ORDER BY created_at DESC LIMIT 100').all();return json({approvals:r.results})}
if(u.pathname==='/v1/approvals'&&request.method==='POST'){if(!requireAdmin(actor))return json({error:'Forbidden'},403);let b;try{b=await request.json()}catch{return json({error:'Invalid JSON'},400)}if(!allowedId(b?.serviceId)||typeof b.clientId!=='string'||!/^[-\w.:]{2,120}$/.test(b.clientId)||!Array.isArray(b.scopes)||b.scopes.length<1||b.scopes.length>20||!b.scopes.every(s=>typeof s==='string'&&/^[a-z][\w:.-]{0,63}$/.test(s)))return json({error:'Invalid approval request'},400);const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO integration_approvals (id,service_id,client_id,requested_scopes,state,requested_by) VALUES (?,?,?,?,'requested',?)").bind(id,b.serviceId,b.clientId,JSON.stringify(b.scopes),actor.sub).run();await audit(env.DB,actor.sub,'approval.requested',id,{serviceId:b.serviceId,clientId:b.clientId});return json({id,state:'requested'},201)}
return json({error:'Not found'},404)
}catch(e){return json({error:'Request failed; check service configuration'},500)}},async scheduled(_event,env){await runScheduledConstructionReminders(env);}};
