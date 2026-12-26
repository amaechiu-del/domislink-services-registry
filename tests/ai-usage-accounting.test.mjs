import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {routeAccountedZeroCost as route,summarizeAccountedUsage as summary} from '../lib/ai-usage-accounting.mjs';
const bank={id:'bank',kind:'validated-banks',enabled:true,authorized:true,externalCostMicros:0};
const free={...bank,id:'free',kind:'verified-free-tier',billingDisabled:true,remainingRequests:2,verifiedUntil:200};
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 for(const name of ['provider-quota','ai-usage-accounting'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO provider_quota VALUES ('free',1,1,0,200,0,200,1)");
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}}),all:async()=>({results:stmt.all(...args)})}}}}};
 return {sql,db};
};
test('bank fallback records zero authorized cost, consumes exactly one free reservation and excludes paid providers',async()=>{
 const {sql,db}=fixture();
 try{
  let calls=0;
  const base={db,appId:'builder',operationId:'op1',now:()=>100,providers:[free,bank,{...free,id:'paid',kind:'paid'}],handlers:{bank:async()=>({status:'miss'}),free:async()=>{calls++;return {status:'success',value:'private-output'}},paid:async()=>assert.fail('paid invoked')},request:'private-prompt'};
  assert.equal((await route(base)).providerId,'free');
  assert.deepEqual(await route(base),{status:'duplicate'});
  assert.equal(calls,1);
  assert.equal(sql.prepare("SELECT remaining_requests AS n FROM provider_quota WHERE provider_id='free'").get().n,0);
  assert.equal((await route({...base,operationId:'op2'})).status,'unavailable');
  assert.equal(calls,1);
  const rows=sql.prepare('SELECT provider_id,status,quota_reserved FROM ai_usage_attempt ORDER BY operation_id,provider_id').all().map(x=>({...x}));
  assert.deepEqual(rows,[{provider_id:'bank',status:'unavailable',quota_reserved:0},{provider_id:'free',status:'success',quota_reserved:1},{provider_id:'bank',status:'unavailable',quota_reserved:0},{provider_id:'free',status:'quota-denied',quota_reserved:0}]);
  const report=await summary({db,appId:'builder',identity:{scopes:['ai:usage:read'],appIds:['builder']},from:0,to:200});
  assert.equal(report.authorizedExternalCostMicros,0);assert.equal(report.actualExternalCostMicros,null);assert.equal(report.billingReconciled,false);
  await assert.rejects(summary({db,appId:'builder',identity:{scopes:['ai:usage:read'],appIds:['other']},from:0,to:200}),/Forbidden/);
 }finally{sql.close();}
});
test('accounting failure before dispatch never consumes quota or calls provider',async()=>{
 const {sql,db}=fixture();
 try{
  const broken={prepare(q){if(q.startsWith('INSERT INTO ai_usage_attempt'))throw new Error('write failed');return db.prepare(q)}};
  const result=await route({db:broken,appId:'studio',operationId:'op',now:()=>100,providers:[free],handlers:{free:async()=>assert.fail('provider invoked')}});
  assert.equal(result.status,'accounting-unavailable');
  assert.equal(sql.prepare("SELECT remaining_requests AS n FROM provider_quota").get().n,1);
 }finally{sql.close();}
});
test('accounting failure after execution stops fallback and duplicate retries',async()=>{
 const {sql,db}=fixture();
 try{
  const broken={prepare(q){if(q.startsWith('UPDATE ai_usage_attempt'))throw new Error('write failed');return db.prepare(q)}};
  let calls=0;
  const opts={db:broken,appId:'studio',operationId:'op',now:()=>100,providers:[bank,free],handlers:{bank:async()=>{calls++;return {status:'miss'}},free:async()=>assert.fail('fallback invoked')}};
  assert.equal((await route(opts)).status,'accounting-unavailable');
  assert.equal((await route(opts)).status,'duplicate');assert.equal(calls,1);
 }finally{sql.close();}
});
