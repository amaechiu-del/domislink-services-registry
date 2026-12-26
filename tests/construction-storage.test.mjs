import test from 'node:test';
import assert from 'node:assert/strict';
import {readConstructionReport} from '../lib/construction-storage.mjs';
test('require scoped access and appropriate evidence types',async()=>{
 const identity={scopes:['construction:read'],appIds:['a']};
 const db={prepare(){return {bind(id){assert.equal(id,'a');return {all:async()=>({results:[{id:'1',status:'verified',kind:'commit',sourceRef:'sha'},{id:'2',status:'verified',kind:'test',sourceRef:'run'}]})}}}}};
 await assert.rejects(readConstructionReport(db,'b',identity),/Forbidden/);
 assert.deepEqual(await readConstructionReport(db,'a',identity),{total:2,built:['2'],outstanding:['1'],blocked:[]});
});
