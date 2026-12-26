import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {scanConstructionReminders} from '../lib/construction-reminder-scan.mjs';

test('scanner resumes bounded pages, skips terminal items and deduplicates queued reminders',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
  for(const name of ['construction-tracker','construction-reminders'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
  const insert=sql.prepare('INSERT INTO construction_item VALUES (?,?,?,?,?,?)');
  const now=72*3600000;
  for(const [id,status,updated] of [['a','failed',0],['b','completed',0],['c','building',0],['d','planned',now-1],['e','production deployed',0],['f','blocked',0],['g','planned',now+1]])insert.run(id,'app',id,id,status,updated);
  const db={prepare(q){return {bind(...args){return {all:async()=>({results:sql.prepare(q).all(...args)}),run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}};
  const first=await scanConstructionReminders({db,limit:2,now});
  assert.deepEqual(first,{scanned:2,candidates:2,inserted:2,partial:true,nextCursor:'c'});
  const second=await scanConstructionReminders({db,limit:2,now,after:first.nextCursor});
  assert.deepEqual(second,{scanned:2,candidates:1,inserted:1,partial:false,nextCursor:null});
  assert.deepEqual(sql.prepare('SELECT item_id FROM construction_reminder ORDER BY item_id').all().map(x=>x.item_id),['a','c','f']);
  assert.equal((await scanConstructionReminders({db,now})).inserted,0);
 }finally{sql.close();}
});
test('scanner refuses invalid bounds and malformed database responses',async()=>{
 const db={prepare(){assert.fail('query should not run')}};
 await assert.rejects(scanConstructionReminders({db,limit:501}),/configuration/);
 await assert.rejects(scanConstructionReminders({db,after:''}),/configuration/);
 const bad={prepare(){return {bind(){return {all:async()=>({success:false,results:[]})}}}}};
 await assert.rejects(scanConstructionReminders({db:bad}),/unavailable/);
});
