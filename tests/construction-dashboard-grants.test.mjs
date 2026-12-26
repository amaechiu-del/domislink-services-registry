import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createApplicationGrantResolver} from '../lib/construction-dashboard-grants.mjs';
test('grant resolver selects active grants for exact subject',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../docs/proposed-schema/construction-application-grants.sql',import.meta.url),'utf8'));
 sql.exec("INSERT INTO construction_application_grant VALUES ('a','allowed',200,NULL),('a','expired',100,NULL),('a','revoked',200,50),('b','private',200,NULL)");
 const db={prepare(q){return {bind(...args){return {all:async()=>({results:sql.prepare(q).all(...args)})}}}}};
 assert.deepEqual(await createApplicationGrantResolver(db,()=>100)('a'),['allowed']);
 sql.close();
});
