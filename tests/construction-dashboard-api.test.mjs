import test from 'node:test';
import assert from 'node:assert/strict';
import {handleDashboard} from '../lib/construction-dashboard-api.mjs';
test('dashboard handler enforces trusted identity and private responses',async()=>{
 const identity={scopes:['construction:read'],appIds:['a']};
 const db={prepare(){return {bind(){return {all:async()=>({results:[]})}}}}};
 const req=q=>new Request('https://example.test/dashboard'+q);
 assert.equal((await handleDashboard(req('?app=b'),{db,identity})).status,403);
 assert.equal((await handleDashboard(req(''),{db})).status,403);
 assert.equal((await handleDashboard(req('?status=bad'),{db,identity})).status,400);
 const response=await handleDashboard(req('?app=a'),{db,identity});
 assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');
});
