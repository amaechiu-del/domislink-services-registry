import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {dispatchReminder} from '../lib/construction-reminder-dispatch.mjs';
test('one active claim and bounded attempts',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
 for(const name of ['construction-tracker','construction-reminders'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO construction_item VALUES ('a','app','batch','title','failed',0); INSERT INTO construction_reminder(reminder_key,item_id,reason,due_at,created_at) VALUES ('a:failed:0:0','a','failure',0,0),('a:failed:0:1','a','failure',0,0)");
 const db={prepare(q){return {bind(...args){return {first:async()=>sql.prepare(q).get(...args),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}};
 let calls=0;
 const deliver=async()=>{calls++;return {status:'success'}};
 const results=await Promise.all([dispatchReminder(db,'a:failed:0:0',deliver,()=>100),dispatchReminder(db,'a:failed:0:0',deliver,()=>100)]);
 assert.equal(calls,1);assert.equal(results.filter(r=>r.status==='sent').length,1);
 for(let i=0;i<6;i++)await dispatchReminder(db,'a:failed:0:1',async()=>({status:'failure'}),()=>100);
 assert.equal(sql.prepare("SELECT attempts FROM construction_reminder WHERE reminder_key='a:failed:0:1'").get().attempts,5);
 assert.equal(sql.prepare("SELECT status FROM construction_reminder WHERE reminder_key='a:failed:0:1'").get().status,'failed');
 }finally{sql.close();}
});
