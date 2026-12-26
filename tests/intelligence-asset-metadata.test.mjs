import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareAssetMetadata,findAssetDuplicates} from '../lib/intelligence-asset-metadata.mjs';
test('fingerprints are deterministic and provenance is mandatory',async()=>{
 const identity={tenantId:'a',subject:'user',scopes:['intelligence:write']};
 const input={assetId:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',bytes:new Uint8Array([1]),contentType:'image/png',provenance:'owner upload',license:'declared ownership'};
 const a=await prepareAssetMetadata(identity,input,1),b=await prepareAssetMetadata(identity,input,2);
 assert.equal(a.hash,b.hash);assert.equal(a.hash.length,64);assert.equal(a.licenseApproved,false);
 await assert.rejects(prepareAssetMetadata(identity,{...input,license:''}),/required/);
});
test('duplicate query binds trusted tenant',async()=>{
 const db={prepare(q){assert.match(q,/tenant_id=\?/);return {bind(tenant,hash){assert.equal(tenant,'a');return {all:async()=>({results:[]})}}}}};
 assert.deepEqual(await findAssetDuplicates(db,{tenantId:'a',scopes:['intelligence:read']},'a'.repeat(64)),[]);
});
