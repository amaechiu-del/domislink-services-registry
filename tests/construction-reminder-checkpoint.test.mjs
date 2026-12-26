import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {advanceConstructionReminderScan} from '../lib/construction-reminder-checkpoint.mjs';
import {dispatchReminder} from '../lib/construction-reminder-dispatch.mjs';
import {runReminderQueue} from '../lib/construction-reminder-runner.mjs';
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 for(const name of ['construction-tracker','construction-reminders','construction-reminder-checkpoint'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 const db={prepare(q){const stmt=sql.prepare(q);const bind=(...args)=>({first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})});return {...bind(),bind};}};
 return {sql,db};
};
test('checkpoint persists pages and restarts without duplicate reminders',async()=>{
 const {sql,db}=fixture();
 try{
  sql.exec("INSERT INTO construction_item VALUES ('a','app','a','a','failed',0),('b','app','b','b','failed',0),('c','app','c','c','failed',0)");
  const a=await advanceConstructionReminderScan({db,limit:2,now:100});
  assert.equal(a.checkpointAdvanced,true);assert.equal(a.nextCursor,'b');
  const b=await advanceConstructionReminderScan({db,limit:2,now:100});
  assert.equal(b.scanned,1);assert.equal(b.nextCursor,null);
  const c=await advanceConstructionReminderScan({db,limit:2,now:100});
  assert.equal(c.inserted,0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM construction_reminder').get().n,3);
 }finally{sql.close();}
});
test('overlapping scans cannot overwrite newer checkpoint revisions',async()=>{
 const {sql,db}=fixture();
 try{
  sql.exec("INSERT INTO construction_item VALUES ('a','app','a','a','failed',0),('b','app','b','b','failed',0)");
  const r=await Promise.all([advanceConstructionReminderScan({db,limit:1,now:100}),advanceConstructionReminderScan({db,limit:1,now:100})]);
  assert.equal(r.filter(x=>x.checkpointAdvanced).length,1);
  assert.equal(sql.prepare('SELECT revision FROM construction_reminder_scan_checkpoint').get().revision,1);
 }finally{sql.close();}
});
test('terminal and changed-state reminders are excluded from direct claim and queue selection',async()=>{
 const {sql,db}=fixture();
 try{
  sql.exec("INSERT INTO construction_item VALUES ('a','app','a','a','failed',0),('b','app','b','b','failed',0),('c','app','c','c','failed',0)");
  await advanceConstructionReminderScan({db,now:100});
  sql.exec("UPDATE construction_item SET status='completed',updated_at=200 WHERE id='a'; UPDATE construction_item SET updated_at=200 WHERE id='b'");
  const seen=[];const deliver=async x=>{seen.push(x.itemId);return {status:'success'}};
  assert.equal((await dispatchReminder(db,'a:failed:0:0',deliver,()=>300)).status,'not-claimed');
  assert.equal((await dispatchReminder(db,'b:failed:0:0',deliver,()=>300)).status,'not-claimed');
  const r=await runReminderQueue({db,deliver,limit:1,now:()=>300});
  assert.deepEqual(seen,['c']);assert.equal(r[0].status,'sent');
 }finally{sql.close();}
});
