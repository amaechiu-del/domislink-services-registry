import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardSummary} from '../lib/construction-dashboard-summary.mjs';
test('dashboard deduplicates authorized applications and rejects mixed scopes',async()=>{
 let queries=0;
 const db={prepare(){return {bind(id){assert.equal(id,'a');queries++;return {all:async()=>({results:[]})}}}}};
 const identity={scopes:['construction:read'],appIds:['a']};
 const result=await dashboardSummary(db,identity,['a','a']);
 assert.equal(result.apps.length,1);assert.equal(queries,1);
 await assert.rejects(dashboardSummary(db,identity,['a','b']),/denied/);
 assert.equal(queries,1);
});
