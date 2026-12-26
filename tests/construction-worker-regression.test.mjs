import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
const req=path=>new Request('https://registry.example.test'+path);
test('existing health and unknown routes remain unchanged',async()=>{
 const health=await worker.fetch(req('/health'),{});
 assert.equal(health.status,200);
 assert.equal((await health.json()).service,'domislink-central-services-registry');
 assert.equal((await worker.fetch(req('/unknown'),{})).status,404);
});
test('dashboard cannot bypass registry authentication or database requirement',async()=>{
 assert.equal((await worker.fetch(req('/v1/construction/dashboard'),{})).status,503);
 for(const flag of ['true','false',undefined]){
  const env={DB:{},CONSTRUCTION_DASHBOARD_ENABLED:flag};
  assert.equal((await worker.fetch(req('/v1/construction/dashboard'),env)).status,401);
  assert.equal((await worker.fetch(req('/v1/construction/evidence?app=a&item=b'),env)).status,401);
  assert.equal((await worker.fetch(req('/v1/services'),env)).status,401);
 }
});

test('scheduled Worker defaults to disabled even with a delivery flag',async()=>{
 await worker.scheduled({}, {CONSTRUCTION_REMINDER_DELIVERY_ENABLED:'true',DB:{prepare(){assert.fail('unexpected database access')}}});
});
