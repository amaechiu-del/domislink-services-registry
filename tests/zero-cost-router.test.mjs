import test from 'node:test';
import assert from 'node:assert/strict';
import {routeZeroCost} from '../lib/zero-cost-router.mjs';
const bank={id:'bank',kind:'validated-banks',enabled:true,authorized:true,externalCostMicros:0};
const free={...bank,id:'free',kind:'verified-free-tier',billingDisabled:true,remainingRequests:1,verifiedUntil:200};
test('fallback after bank miss with reserved free capacity',async()=>{
 const r=await routeZeroCost({providers:[free,bank],handlers:{bank:async()=>({status:'miss'}),free:async()=>({status:'success',value:'answer'})},reserve:async()=>true,now:()=>100});
 assert.equal(r.providerId,'free');assert.equal(r.value,'answer');
});
test('never call external provider without reservation',async()=>{
 let calls=0;const handlers={free:async()=>{calls++;return {status:'success',value:1}}};
 for(const reserve of [undefined,async()=>false,async()=>{throw Error('quota')}]) assert.equal((await routeZeroCost({providers:[free],handlers,reserve,now:()=>100})).status,'unavailable');
 assert.equal(calls,0);
});
test('paid handler is never invoked',async()=>{
 let calls=0;await routeZeroCost({providers:[{...free,kind:'paid'}],handlers:{free:()=>{calls++}},now:()=>100});assert.equal(calls,0);
});
