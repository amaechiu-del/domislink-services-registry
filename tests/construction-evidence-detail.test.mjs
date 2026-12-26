import test from 'node:test';
import assert from 'node:assert/strict';
import {readConstructionEvidence} from '../lib/construction-evidence-detail.mjs';
test('scoped evidence detail excludes unauthorized links and queries',async()=>{
 let calls=0;
 const db={prepare(q){assert.match(q,/i.app_id=\? AND i.id=\?/);return {bind(a,i){calls++;assert.equal(a,'a');assert.equal(i,'batch');return {all:async()=>({results:[{kind:'test',sourceRef:'https://github.com/owner/repo/actions/runs/1',observedAt:1},{kind:'test',sourceRef:'https://evil.test',observedAt:2}]})}}}}};
 const identity={scopes:['construction:read'],appIds:['a']};
 const args={appId:'a',itemId:'batch',approvedRepositories:['owner/repo']};
 const result=await readConstructionEvidence(db,identity,args);
 assert.equal(result.evidence[0].link.label,'CI evidence');assert.equal(result.evidence[1].link,null);
 assert.equal('sourceRef' in result.evidence[1],false);
 await assert.rejects(readConstructionEvidence(db,identity,{...args,appId:'b'}),/Forbidden/);
 assert.equal(calls,1);
});
