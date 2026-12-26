import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleBuilderLayoutAccounting as handle} from '../lib/builder-layout-accounting.mjs';
const secret='synthetic-accounting-secret-000000000000';
const issuer='https://sso-staging.example.test';
const input={schema:'domislink.builder-layout-request.v1',application:'builder',operationId:'00000000-0000-4000-8000-000000000001',actor:{issuer,subject:'fixture'},mission:{title:'Example',description:'Consulting services',language:'en',theme:'dark'},policy:{maxExternalCostMicros:0,allowExternalProviders:false}};
const request=(data=input,token=secret)=>new Request('https://central-ai-accounting.internal/v1/internal/builder/layout',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data)});
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 for(const name of ['intelligence-bank','ai-usage-accounting','provider-quota'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})}}}}};
 return {sql,env:{DB:db,CENTRAL_BUILDER_LAYOUT_ENABLED:'true',STUDIO_LAYOUT_ACCOUNTING_TOKEN:secret,BUILDER_LAYOUT_SSO_ISSUER:issuer}};
};
test('private contract denies missing or invalid auth and external spending',async()=>{
 const {sql,env}=fixture();
 try{
  assert.equal((await handle(request(),{...env,CENTRAL_BUILDER_LAYOUT_ENABLED:'false'})).status,503);
  assert.equal((await handle(request(input,'wrong'),env)).status,403);
  assert.equal((await handle(request({...input,policy:{...input.policy,allowExternalProviders:true}}),env)).status,400);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM ai_usage_operation').get().n,0);
 }finally{sql.close();}
});
test('bank-first accounted deterministic fallback and duplicate protection',async()=>{
 const {sql,env}=fixture();
 try{
  const res=await handle(request(),env,()=>100);assert.equal(res.status,200);
  const value=await res.json();assert.equal(value.source,'deterministic-rules');assert.equal(value.accountingStatus,'recorded');assert.equal(value.authorizedExternalCostMicros,0);assert.equal(value.proposal.headline,'Example');
  assert.equal((await handle(request(),env,()=>100)).status,409);
  assert.deepEqual(sql.prepare('SELECT status FROM ai_usage_attempt ORDER BY provider_id').all().map(x=>x.status),['unavailable','success']);
 }finally{sql.close();}
});
test('validated shared bank precedes deterministic rules; private record is not searched',async()=>{
 const {sql,env}=fixture();
 try{
  const m=input.mission;
  const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([m.title,m.description,m.language,m.theme])))).toString('hex');
  const insert=sql.prepare("INSERT INTO intelligence_bank(id,created_by,bank,lookup_key,version,language,tenant_id,visibility,status,license_approved,provenance,review_until,value_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)");
  const value={headline:'Reviewed example',summary:'Reviewed text',about:'Shared approved template',features:[]};
  insert.run('shared','reviewer','templates','builder-layout:'+hash,'v1','en',null,'shared','validated',1,'fixture',200,JSON.stringify(value));
  insert.run('private','owner','templates','builder-layout:'+hash,'v1','en','other','tenant','validated',1,'fixture',200,JSON.stringify({...value,headline:'private'}));
  const body=await (await handle(request(),env,()=>100)).json();assert.equal(body.source,'validated-banks');assert.deepEqual(body.proposal,value);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM ai_usage_attempt').get().n,1);
 }finally{sql.close();}
});
