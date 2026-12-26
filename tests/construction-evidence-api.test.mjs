import test from 'node:test';
import assert from 'node:assert/strict';
import {handleConstructionEvidence as handle} from '../lib/construction-evidence-api.mjs';
test('evidence endpoint denies unauthorized requests before resolving repositories',async()=>{
 let calls=0;
 const deps={identity:{scopes:['construction:read'],appIds:['a']},resolveApprovedRepositories:async app=>{calls++;assert.equal(app,'a');return ['owner/repo']},db:{prepare:()=>({bind:()=>({all:async()=>({results:[]})})})}};
 const req=(query,method='GET')=>new Request('https://example.test/v1/construction/evidence?'+query,{method});
 assert.equal((await handle(req('app=b&item=x'),deps)).status,403);
 assert.equal((await handle(req('app=a&item=x','POST'),deps)).status,405);
 assert.equal((await handle(req('app=a&app=a&item=x'),deps)).status,400);
 assert.equal(calls,0);
 const result=await handle(req('app=a&item=x&repository=evil/repo'),deps);
 assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'no-store');assert.equal(calls,1);
});
