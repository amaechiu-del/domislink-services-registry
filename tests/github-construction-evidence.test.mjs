import test from 'node:test';
import assert from 'node:assert/strict';
import {collectGitHubEvidence} from '../lib/github-construction-evidence.mjs';
const sha='a'.repeat(40), repository='owner/repo';
const opts={sha,repository,approvedRepositories:[repository],workflowId:12,token:'test-token'};
test('accept only successful exact workflow and commit',async()=>{
 const fetcher=async url=>({ok:true,json:async()=>url.includes('/commits/')?{sha}:{total_count:101,workflow_runs:[{id:1,head_sha:sha,workflow_id:12,status:'completed',conclusion:'success'},{id:2,head_sha:sha,workflow_id:13,status:'completed',conclusion:'success'},{id:3,head_sha:'b'.repeat(40),workflow_id:12,status:'completed',conclusion:'success'}]}});
 const r=await collectGitHubEvidence({...opts,fetcher});
 assert.equal(r.evidence.length,2);assert.equal(r.partial,true);assert.match(r.evidence[1].sourceRef,/runs\/1$/);
});
test('reject unapproved repository and mismatched commit',async()=>{
 await assert.rejects(collectGitHubEvidence({...opts,approvedRepositories:[]}),/Invalid/);
 await assert.rejects(collectGitHubEvidence({...opts,fetcher:async()=>({ok:true,json:async()=>({sha:'wrong'})})}),/mismatch/);
});
