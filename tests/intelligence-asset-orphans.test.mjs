import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAssetOrphans} from '../lib/intelligence-asset-orphans.mjs';
test('audit reports old uncatalogued objects only',async()=>{
 const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',now=172800000;
 const bucket={list:async opts=>{assert.equal(opts.prefix,'intelligence/a/');return {objects:[{key:'intelligence/a/'+id,uploaded:new Date(0)},{key:'intelligence/b/'+id,uploaded:new Date(0)},{key:'intelligence/a/bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',uploaded:new Date(now)}],truncated:false}}};
 const db={prepare(){return {bind(t,i){assert.equal(t,'a');assert.equal(i,id);return {first:async()=>null}}}}};
 const identity={tenantId:'a',scopes:['intelligence:audit']};
 assert.equal((await inspectAssetOrphans(db,bucket,identity,{now})).candidates.length,1);
 await assert.rejects(inspectAssetOrphans(db,bucket,{...identity,scopes:[]},{now}),/Invalid/);
});
