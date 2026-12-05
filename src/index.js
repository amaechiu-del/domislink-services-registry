import { getService, lifecycles, listServices } from './catalog.js';
import {createRemoteJWKSet,jwtVerify} from 'jose';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const invalid=()=>json({error:'Unauthorized'},401);
const allowedId=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{1,63}$/.test(s);
const allowedUrl=s=>s==null||(typeof s==='string'&&s.startsWith('https://')&&(()=>{try{const u=new URL(s);return !u.username&&!u.password&&!u.hash}catch{return false}})());
const roles=payload=>Array.isArray(payload.roles)?payload.roles:[];
const scopes=payload=>typeof payload.scope==='string'?payload.scope.split(' '):[];
const requireAdmin=payload=>roles(payload).includes('domislink:services:admin')&&scopes(payload).includes('services:write');
const requireReader=payload=>requireAdmin(payload)||scopes(payload).includes('services:read');
const serviceName = 'domislink-central-services-registry';

async function readiness(db) {
  try {
    const tables = ['services', 'service_dependencies', 'integration_approvals', 'health_observations', 'audit_events'];
    const results = await db.batch(tables.map(table => db.prepare(`SELECT 1 FROM ${table} LIMIT 1`)));
    if (results.length === tables.length && results.every(result => result.success)) {
      return json({ ok: true, service: serviceName, database: 'ready' });
    }
  } catch {
    // Driver diagnostics and binding details are kept out of the public response.
  }
  return json({ ok: false, service: serviceName, database: 'unavailable' }, 503);
}
async function authenticate(request,env){const header=request.headers.get('authorization')||'';if(!header.startsWith('Bearer '))return null;const token=header.slice(7);if(!env.SSO_ISSUER||!env.SSO_JWKS_URL||!env.REGISTRY_AUDIENCE)return null;try{const {payload}=await jwtVerify(token,createRemoteJWKSet(new URL(env.SSO_JWKS_URL)),{issuer:env.SSO_ISSUER,audience:env.REGISTRY_AUDIENCE,algorithms:['RS256'],requiredClaims:['sub','exp']});return typeof payload.sub==='string'&&payload.sub&&payload.aud===env.REGISTRY_AUDIENCE?payload:null}catch{return null}}
function audit(db, actor, action, target, detail) {
  return db.prepare('INSERT INTO audit_events (id,actor_sub,action,target_id,detail) VALUES (?,?,?,?,?)')
    .bind(crypto.randomUUID(), actor, action, target, JSON.stringify(detail));
}
export default {async fetch(request,env){const u=new URL(request.url);if(request.method==='GET'&&u.pathname==='/health')return json({ok:true,service:serviceName,database:'not checked'});if(request.method==='GET'&&u.pathname==='/ready')return readiness(env.DB);if(!u.pathname.startsWith('/v1/'))return json({error:'Not found'},404);if(!env.DB)return json({error:'Database not configured'},503);const actor=await authenticate(request,env);if(!actor)return invalid();if(!requireReader(actor))return json({error:'Forbidden'},403);
try{
if (u.pathname === '/v1/services' && request.method === 'GET') {
  const catalog = await listServices(env.DB, u.searchParams);
  return catalog ? json(catalog) : json({ error: 'Invalid catalog filters or cursor' }, 400);
}
if (u.pathname === '/v1/services' && request.method === 'POST') {
  if (!requireAdmin(actor)) return json({ error: 'Forbidden' }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!allowedId(body?.id) || typeof body.name !== 'string' || !body.name.trim() ||
      body.name.length > 120 || typeof body.category !== 'string' || !body.category.trim() ||
      body.category.length > 64 || !allowedUrl(body.baseUrl) ||
      !lifecycles.includes(body.lifecycle || 'planned')) {
    return json({ error: 'Invalid service data' }, 400);
  }
  const name = body.name.trim();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO services (id,name,category,lifecycle,repository,base_url) VALUES (?,?,?,?,?,?)')
      .bind(body.id, name, body.category.trim(), body.lifecycle || 'planned', body.repository || null, body.baseUrl || null),
    audit(env.DB, actor.sub, 'service.created', body.id, { name })
  ]);
  return json({ id: body.id }, 201);
}
const match = u.pathname.match(/^\/v1\/services\/([a-z][a-z0-9-]{1,63})$/);
if (match && request.method === 'GET') {
  const detail = await getService(env.DB, match[1]);
  return detail ? json(detail) : json({ error: 'Not found' }, 404);
}
if(u.pathname==='/v1/approvals'&&request.method==='GET'){if(!requireAdmin(actor))return json({error:'Forbidden'},403);const r=await env.DB.prepare('SELECT id,service_id,client_id,requested_scopes,state,requested_by,decided_by,created_at,decided_at FROM integration_approvals ORDER BY created_at DESC LIMIT 100').all();return json({approvals:r.results})}
if(u.pathname==='/v1/approvals'&&request.method==='POST'){if(!requireAdmin(actor))return json({error:'Forbidden'},403);let b;try{b=await request.json()}catch{return json({error:'Invalid JSON'},400)}if(!allowedId(b?.serviceId)||typeof b.clientId!=='string'||!/^[-\w.:]{2,120}$/.test(b.clientId)||!Array.isArray(b.scopes)||b.scopes.length<1||b.scopes.length>20||!b.scopes.every(s=>typeof s==='string'&&/^[a-z][\w:.-]{0,63}$/.test(s)))return json({error:'Invalid approval request'},400);const id=crypto.randomUUID();await env.DB.batch([env.DB.prepare("INSERT INTO integration_approvals (id,service_id,client_id,requested_scopes,state,requested_by) VALUES (?,?,?,?,'requested',?)").bind(id,b.serviceId,b.clientId,JSON.stringify(b.scopes),actor.sub),audit(env.DB,actor.sub,'approval.requested',id,{serviceId:b.serviceId,clientId:b.clientId})]);return json({id,state:'requested'},201)}
return json({error:'Not found'},404)
}catch(e){return json({error:'Request failed; check service configuration'},500)}}};
