import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverRepositories} from '../lib/github-repository-inventory.mjs';
import {collectPagesDeployments} from '../lib/cloudflare-deployment-evidence.mjs';
test('filter owners and deduplicate repositories across pages',async()=>{
 const repo={id:1,full_name:'owner/repo',owner:{login:'owner'},default_branch:'main'};
 let calls=0;
 const result=await discoverRepositories({token:'test',owners:['owner'],fetcher:async()=>({ok:true,json:async()=>++calls===1?Array(100).fill(repo):[repo,{...repo,id:2,full_name:'other/repo',owner:{login:'other'}}]})});
 assert.equal(result.repositories.length,1);assert.equal(result.partial,false);assert.equal(calls,2);
});
test('Pages scope and partial observations',async()=>{
 const accountId='a'.repeat(32),project='app';
 const opts={accountId,project,token:'test',approvedProjects:[{accountId,project}],fetcher:async()=>({ok:true,json:async()=>({success:true,result_info:{total_count:30},result:[{id:'d',environment:'preview',latest_stage:{status:'success'}}]})})};
 const r=await collectPagesDeployments(opts);assert.equal(r.partial,true);assert.equal(r.observations[0].environment,'preview');
 await assert.rejects(collectPagesDeployments({...opts,approvedProjects:[]}),/scope/);
});
