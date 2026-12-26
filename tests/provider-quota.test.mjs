import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createQuotaReservation} from '../lib/provider-quota.mjs';
test('quota cannot overspend and rejects unsafe windows and billing',async()=>{
 const sql=new DatabaseSync(':memory:');
 try {
 sql.exec(readFileSync(new URL('../docs/proposed-schema/provider-quota.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO provider_quota VALUES ('free',1,1,0,200,0,200,2),('paid',1,0,0,200,0,200,2),('expired',1,1,0,99,0,200,2)");
 const db={prepare(q){return {bind(...args){return {run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})}}}}};
 const reserve=createQuotaReservation(db,()=>100);
 const results=await Promise.all(Array.from({length:10},()=>reserve('free')));
 assert.equal(results.filter(Boolean).length,2);
 assert.equal(await reserve('paid'),false);
 assert.equal(await reserve('expired'),false);
 assert.equal(await reserve('unknown'),false);
 assert.equal(sql.prepare("SELECT remaining_requests FROM provider_quota WHERE provider_id='free'").get().remaining_requests,0);
 } finally {sql.close();}
});
