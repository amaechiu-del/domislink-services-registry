import test from 'node:test';
import assert from 'node:assert/strict';
import {createDashboardClient} from '../lib/construction-dashboard-client.mjs';
test('client uses same-origin authorized request without URL token',async()=>{
 let calls=0;
 const load=createDashboardClient({getAccessToken:async()=>'test-token',fetcher:async(url,opts)=>{
  calls++;assert.equal(url,'/v1/construction/dashboard?status=blocked&search=&app=a');
  assert.equal(opts.headers.Authorization,'Bearer test-token');assert.equal(opts.redirect,'error');
  return Response.json({apps:[],observedAt:1});
 }});
 await load({apps:['a','a'],status:'blocked'});
 await assert.rejects(load({status:'invalid'}),/Invalid/);
 assert.equal(calls,1);
});
