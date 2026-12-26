import test from 'node:test';
import assert from 'node:assert/strict';
import {storeAsset,readAsset} from '../lib/intelligence-assets.mjs';
test('private asset keys are tenant scoped and drafts remain drafts',async()=>{
 const objects=new Map(),bucket={put:async(k,v,o)=>objects.set(k,{v,o}),get:async k=>objects.get(k)??null};
 const identity={tenantId:'a',scopes:['intelligence:write','intelligence:read']};
 const asset=await storeAsset(bucket,identity,{bytes:new Uint8Array([1]),contentType:'image/png'});
 assert.equal(asset.status,'draft');
 assert.ok(await readAsset(bucket,identity,asset.id));
 assert.equal(await readAsset(bucket,{...identity,tenantId:'b'},asset.id),null);
 await assert.rejects(readAsset(bucket,{...identity,scopes:[]},asset.id),/denied/);
 await assert.rejects(storeAsset(bucket,identity,{bytes:new Uint8Array([1]),contentType:'text/html'}),/Invalid/);
 await assert.rejects(readAsset(bucket,identity,'../secret'),/Invalid/);
});
