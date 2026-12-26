import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleProviders,selectZeroCostProvider} from '../lib/zero-cost-policy.mjs';
const p = {id:'free',kind:'verified-free-tier',enabled:true,authorized:true,externalCostMicros:0,billingDisabled:true,remainingRequests:1,verifiedUntil:200};
test('banks precede external free providers',()=>assert.equal(selectZeroCostProvider([p,{...p,id:'bank',kind:'validated-banks'}],100).providerId,'bank'));
test('reject paid, unknown cost, expired, exhausted and unauthorized',()=>{
 for(const change of [{externalCostMicros:1},{externalCostMicros:undefined},{verifiedUntil:100},{remainingRequests:0},{authorized:false},{billingDisabled:false},{kind:'paid'}]) assert.deepEqual(eligibleProviders([{...p,...change}],100),[]);
});
test('valid free capacity is eligible',()=>assert.equal(selectZeroCostProvider([p],100).providerId,'free'));
test('no capacity fails closed',()=>assert.equal(selectZeroCostProvider([],100).status,'unavailable'));
