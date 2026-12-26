import test from 'node:test';
import assert from 'node:assert/strict';
import {createProviderRegistry} from '../lib/provider-registry.mjs';
const p={id:'bank',kind:'validated-banks',enabled:true,authorized:true,externalCostMicros:0,capabilities:['text']};
test('scope providers to requested capability and zero cost',()=>{
 const r=createProviderRegistry([p,{...p,id:'paid',externalCostMicros:1}]);
 assert.deepEqual(r.eligible('text').map(x=>x.id),['bank']);
 assert.deepEqual(r.eligible('image'),[]);
});
test('reject duplicate identities and snapshot capabilities',()=>{
 assert.throws(()=>createProviderRegistry([p,p]));
 const q={...p,capabilities:['text']};const r=createProviderRegistry([q]);q.capabilities.push('image');assert.deepEqual(r.eligible('image'),[]);
});
