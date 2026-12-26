import {routeZeroCost} from './zero-cost-router.mjs';
import {createQuotaReservation} from './provider-quota.mjs';
const validId=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(value);
const changes=result=>result?.success!==false&&result?.meta?.changes===1;
const time=now=>{const t=now();if(!Number.isSafeInteger(t)||t<0)throw new Error('Invalid accounting clock');return t;};

// Server-owned app and operation IDs; no prompts, completions, or credentials persisted.
// A repeated operation ID is deliberately not re-executed, even after a crash.
export async function routeAccountedZeroCost({db,appId,operationId,providers,handlers,request,now=Date.now}){
 if(!db?.prepare||!validId(appId)||!validId(operationId))throw new Error('Invalid accounting context');
 const start=await db.prepare("INSERT INTO ai_usage_operation(app_id,operation_id,started_at) VALUES(?,?,?) ON CONFLICT(app_id,operation_id) DO NOTHING").bind(appId,operationId,time(now)).run();
 if(start?.success===false||![0,1].includes(start?.meta?.changes))throw new Error('Accounting unavailable');
 if(!changes(start))return {status:'duplicate'};
 const finishOperation=async status=>{
  const r=await db.prepare("UPDATE ai_usage_operation SET status=?,finished_at=? WHERE app_id=? AND operation_id=? AND status='started'").bind(status,time(now),appId,operationId).run();
  if(!changes(r))throw new Error('Accounting unavailable');
 };
 const audit={
  async begin(p){
   if(!validId(p.id)||p.externalCostMicros!==0)throw new Error('Invalid provider');
   const r=await db.prepare("INSERT INTO ai_usage_attempt(app_id,operation_id,provider_id,provider_kind,authorized_cost_micros,started_at) VALUES(?,?,?,?,0,?)").bind(appId,operationId,p.id,p.kind,time(now)).run();
   if(!changes(r))throw new Error('Accounting unavailable');
  },
  async finish(p,status,reserved){
   const r=await db.prepare("UPDATE ai_usage_attempt SET status=?,quota_reserved=?,finished_at=? WHERE app_id=? AND operation_id=? AND provider_id=? AND status='started'").bind(status,Number(reserved),time(now),appId,operationId,p.id).run();
   if(!changes(r))throw new Error('Accounting unavailable');
  }
 };
 try{
  const result=await routeZeroCost({providers,handlers,request,now,audit,reserve:createQuotaReservation(db,now)});
  await finishOperation(result.status);
  return result;
 }catch{
  try{await finishOperation('accounting-failure');}catch{}
  return {status:'accounting-unavailable'};
 }
}

export async function summarizeAccountedUsage({db,appId,identity,from,to}){
 if(!validId(appId)||!identity?.scopes?.includes('ai:usage:read')||!Array.isArray(identity.appIds)||!identity.appIds.includes(appId))throw new Error('Forbidden');
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<=from)throw new Error('Invalid usage window');
 const r=await db.prepare("SELECT provider_kind AS kind,status,COUNT(*) AS count,SUM(COALESCE(quota_reserved,0)) AS reserved FROM ai_usage_attempt WHERE app_id=? AND started_at>=? AND started_at<? GROUP BY provider_kind,status ORDER BY provider_kind,status").bind(appId,from,to).all();
 if(r.success===false||!Array.isArray(r.results))throw new Error('Accounting unavailable');
 return {appId,from,to,authorizedExternalCostMicros:0,actualExternalCostMicros:null,billingReconciled:false,attempts:r.results};
}
