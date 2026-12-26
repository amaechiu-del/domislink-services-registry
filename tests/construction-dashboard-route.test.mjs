import test from 'node:test';
import assert from 'node:assert/strict';
import {createDashboardRoute} from '../lib/construction-dashboard-route.mjs';
test('trusted server grants override identity claims and request headers',async()=>{
 const route=createDashboardRoute({db:{},verifyIdentity:async()=>({subject:'user',scopes:['construction:read'],appIds:['private']}),resolveApplicationGrants:async()=>['allowed']});
 const request=new Request('https://example.test/v1/construction/dashboard?app=private',{headers:{'X-App-Ids':'private'}});
 assert.equal((await route(request)).status,403);
 assert.equal(await route(new Request('https://example.test/health')),null);
});

test('identity failures, missing scopes and grant failures fail closed',async()=>{
 const request=new Request('https://example.test/v1/construction/dashboard');
 const db={prepare(){return {bind(){return {all:async()=>({results:[]})}}}}};
 const base={db,verifyIdentity:async()=>({subject:'user',scopes:['construction:read']}),resolveApplicationGrants:async()=>['allowed']};
 assert.equal((await createDashboardRoute({...base,verifyIdentity:async()=>{throw Error('invalid')}})(request)).status,401);
 assert.equal((await createDashboardRoute({...base,verifyIdentity:async()=>({subject:'user',scopes:[]})})(request)).status,403);
 assert.equal((await createDashboardRoute({...base,resolveApplicationGrants:async()=>{throw Error('unavailable')}})(request)).status,403);
 assert.equal((await createDashboardRoute({...base,resolveApplicationGrants:async()=>[null]})(request)).status,403);
 assert.equal((await createDashboardRoute(base)(request)).status,200);
});
