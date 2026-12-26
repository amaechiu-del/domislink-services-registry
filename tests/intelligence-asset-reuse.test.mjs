import test from 'node:test';
import assert from 'node:assert/strict';
import {reuseValidatedAsset} from '../lib/intelligence-asset-reuse.mjs';
test('reuse verifies hash and tenant path',async()=>{
 const bytes=new Uint8Array([1,2,3]),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
 const db={prepare(q){assert.match(q,/status='validated' AND license_approved=1/);return {bind(t,h){assert.equal(t,'a');assert.equal(h,hash);return {all:async()=>({results:[{assetId:id,size:3,contentType:'image/png'}]})}}}}};
 const identity={tenantId:'a',scopes:['intelligence:read']};
 const bucket={get:async k=>{assert.equal(k,'intelligence/a/'+id);return {size:3,arrayBuffer:async()=>bytes.buffer}}};
 assert.equal((await reuseValidatedAsset(db,bucket,identity,hash)).assetId,id);
 assert.equal(await reuseValidatedAsset(db,{get:async()=>({size:3,arrayBuffer:async()=>new Uint8Array([3,2,1]).buffer})},identity,hash),null);
 await assert.rejects(reuseValidatedAsset(db,bucket,{...identity,scopes:[]},hash),/Invalid/);
});
