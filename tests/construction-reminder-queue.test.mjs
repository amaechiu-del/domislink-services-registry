import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {enqueueConstructionReminders} from '../lib/construction-reminder-queue.mjs';
test('repeated scans do not duplicate reminders',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
 for(const name of ['construction-tracker','construction-reminders'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO construction_item VALUES ('a','app','batch','title','failed',0)");
 const db={prepare(q){return {bind(...args){return {run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}};
 const items=[{id:'a',status:'failed',updatedAt:0}];
 assert.equal((await enqueueConstructionReminders(db,items,100)).inserted,1);
 assert.equal((await enqueueConstructionReminders(db,items,200)).inserted,0);
 }finally{sql.close();}
});
