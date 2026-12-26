import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createCentralReminderDelivery,runScheduledConstructionReminders as run} from '../lib/construction-reminder-scheduled.mjs';
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 for(const name of ['construction-tracker','construction-reminders','construction-reminder-checkpoint'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO construction_item VALUES ('a','app','batch','title','failed',0)");
 const db={prepare(q){const stmt=sql.prepare(q);const bind=(...args)=>({first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});return {...bind(),bind};}};
 return {sql,db};
};
test('disabled scan has no side effects even if delivery is enabled',async()=>{
 const DB={prepare(){assert.fail('database access')}};
 const env={DB,CONSTRUCTION_REMINDER_DELIVERY_ENABLED:'true'};
 assert.deepEqual(await run(env),{status:'disabled'});
});
test('scan-only mode persists reminders without calling delivery',async()=>{
 const {sql,db}=fixture();
 try{
  const env={DB:db,CONSTRUCTION_REMINDER_SCAN_ENABLED:'true',CONSTRUCTION_REMINDER_DELIVERY:{fetch(){assert.fail('delivery called')}}};
  const result=await run(env,{now:()=>100});
  assert.equal(result.status,'scan-only');assert.equal(result.scan.inserted,1);
  assert.equal(sql.prepare('SELECT status FROM construction_reminder').get().status,'pending');
 }finally{sql.close();}
});
test('delivery requires a service binding before any scan mutation',async()=>{
 const {sql,db}=fixture();
 try{
  await assert.rejects(run({DB:db,CONSTRUCTION_REMINDER_SCAN_ENABLED:'true',CONSTRUCTION_REMINDER_DELIVERY_ENABLED:'true'}),/binding required/);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM construction_reminder').get().n,0);
 }finally{sql.close();}
});
test('approved binding receives only minimal idempotent request and acknowledgement records success',async()=>{
 const {sql,db}=fixture();
 try{
  let calls=0;
  const binding={fetch:async(url,opts)=>{
   calls++;assert.equal(url,'https://construction-reminder.internal/v1/deliver');
   assert.equal(opts.method,'POST');assert.equal(opts.redirect,'error');
   const payload=JSON.parse(opts.body);
   assert.deepEqual(payload,{itemId:'a',idempotencyKey:'a:failed:0:0',reason:'failure'});
   assert.equal(opts.headers['idempotency-key'],payload.idempotencyKey);
   return Response.json({status:'success',idempotencyKey:payload.idempotencyKey});
  }};
  const env={DB:db,CONSTRUCTION_REMINDER_SCAN_ENABLED:'true',CONSTRUCTION_REMINDER_DELIVERY_ENABLED:'true',CONSTRUCTION_REMINDER_DELIVERY:binding};
  assert.deepEqual((await run(env,{now:()=>100})).delivery,{attempted:1,sent:1});
  assert.equal((await run(env,{now:()=>100})).delivery.attempted,0);
  assert.equal(calls,1);
 }finally{sql.close();}
});
test('unmatched or unsuccessful acknowledgements cannot mark delivery successful',async()=>{
 const reminder={itemId:'a',idempotencyKey:'stable',reason:'failure'};
 for(const response of [Response.json({status:'success',idempotencyKey:'wrong'}),new Response('',{status:503}),Response.json({status:'queued',idempotencyKey:'stable'})]){
  assert.deepEqual(await createCentralReminderDelivery({fetch:async()=>response})(reminder),{status:'failure'});
 }
});
