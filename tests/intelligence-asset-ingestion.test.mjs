import test from 'node:test';
import assert from 'node:assert/strict';
import {ingestAsset} from '../lib/intelligence-asset-ingestion.mjs';
test('ingestion ignores caller approval and tenant fields',async()=>{
 let key,args;
 const bucket={put:async k=>{key=k}};
 const db={prepare(q){assert.match(q,/0,'draft'/);return {bind(...a){args=a;return {run:async()=>({meta:{changes:1}})}}}}};
 const identity={tenantId:'trusted',subject:'creator',scopes:['intelligence:write']};
 const result=await ingestAsset(db,bucket,identity,{bytes:new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]),contentType:'image/png',provenance:'upload',license:'declared',tenantId:'other',status:'validated',licenseApproved:true},1);
 assert.equal(result.status,'draft');assert.equal(args[1],'trusted');assert.equal(args[2],'creator');assert.equal(key,'intelligence/trusted/'+result.assetId);
});

test('invalid signature never reaches storage',async()=>{const identity={tenantId:'a',subject:'creator',scopes:['intelligence:write']};await assert.rejects(ingestAsset(null,{put:async()=>assert.fail('unexpected write')},identity,{bytes:new Uint8Array(12),contentType:'image/png',provenance:'upload',license:'declared'},1),/signature mismatch/);});
