import test from 'node:test';
import assert from 'node:assert/strict';
import {collectWorkerDeployments} from '../lib/cloudflare-workers-inventory.mjs';
import {collectPagesDeployments} from '../lib/cloudflare-deployment-evidence.mjs';
import {collectStorageInventory} from '../lib/cloudflare-storage-inventory.mjs';

const accountId='a'.repeat(32), token='synthetic-token';
const worker={accountId,token,worker:'registry',approvedWorkers:[{accountId,worker:'registry'}]};
const pages={accountId,token,project:'registry',approvedProjects:[{accountId,project:'registry'}]};
const storage={accountId,token,approvedAccounts:[accountId]};
const ok=data=>({ok:true,json:async()=>({success:true,...data})});
const inspect=(url,options)=>{
 assert.equal(new URL(url).origin,'https://api.cloudflare.com');
 assert.equal(options.headers.Authorization,'Bearer '+token);
 assert.equal(options.redirect,'error');
 assert.equal(options.method??'GET','GET');
 assert.ok(options.signal instanceof AbortSignal);
};

test('Workers inventory is scoped, read-only and never claims completeness',async()=>{
 const r=await collectWorkerDeployments({...worker,fetcher:async(url,options)=>{
  inspect(url,options);
  assert.equal(new URL(url).pathname,'/client/v4/accounts/'+accountId+'/workers/scripts/registry/deployments');
  return ok({result:{deployments:[{id:'d',created_on:'2026-12-26T00:00:00Z',strategy:'percentage',secret:token,versions:[{version_id:'v',percentage:100,secret:token}]}]}});
 }});
 assert.deepEqual(r,{worker:'registry',completeness:'unverified',observations:[{id:'d',createdAt:'2026-12-26T00:00:00Z',strategy:'percentage',versions:[{id:'v',percentage:100}]}]});
});

test('All collectors reject unapproved targets before fetching',async()=>{
 const fetcher=async()=>assert.fail('unauthorized network request');
 await assert.rejects(collectWorkerDeployments({...worker,worker:'other',fetcher}),/scope/);
 await assert.rejects(collectPagesDeployments({...pages,project:'other',fetcher}),/scope/);
 await assert.rejects(collectStorageInventory({...storage,approvedAccounts:[],fetcher}),/scope/);
 await assert.rejects(collectStorageInventory({...storage,maxPages:101,fetcher}),/scope/);
});

test('All collectors reject failed HTTP and malformed response envelopes',async()=>{
 for(const [fn,opts] of [[collectWorkerDeployments,worker],[collectPagesDeployments,pages],[collectStorageInventory,storage]]){
  await assert.rejects(fn({...opts,fetcher:async()=>({ok:false,status:403})}),/unavailable/);
  await assert.rejects(fn({...opts,fetcher:async()=>ok({result:{unexpected:true}})}),/Invalid/);
 }
});

test('Pages inventory retains selected evidence and reports incomplete pagination',async()=>{
 const fetcher=async(url,options)=>{
  inspect(url,options);const parsed=new URL(url);
  assert.equal(parsed.searchParams.get('per_page'),'25');
  assert.equal(parsed.searchParams.get('page'),'1');
  return ok({result:[{id:'p',environment:'preview',latest_stage:{status:'success',name:'deploy'},deployment_trigger:{metadata:{commit_hash:'sha'}},created_on:'date',secret:token}],result_info:{total_count:30}});
 };
 const r=await collectPagesDeployments({...pages,fetcher});
 assert.equal(r.partial,true);
 assert.deepEqual(r.observations,[{id:'p',environment:'preview',status:'success',stage:'deploy',commit:'sha',createdAt:'date'}]);
});

test('D1 and R2 inventory deduplicates observations and encodes cursors',async()=>{
 const calls=[];
 const r=await collectStorageInventory({...storage,fetcher:async(url,options)=>{
  inspect(url,options);const u=new URL(url);calls.push(u);
  if(u.pathname.endsWith('/d1/database'))return ok({result:u.searchParams.get('page')==='1'?Array(100).fill({uuid:'db',name:'registry',secret:token}):[{uuid:'db',name:'registry'}]});
  if(!u.searchParams.has('cursor'))return ok({result:{buckets:[{name:'files',location:'WEUR',secret:token}]},result_info:{cursor:'a+b/='}});
  assert.equal(u.searchParams.get('cursor'),'a+b/=');
  return ok({result:{buckets:[{name:'files',location:'WEUR'},{name:'other',location:'ENAM'}]}});
 }});
 assert.equal(calls.length,4);
 assert.deepEqual(r,{databases:[{id:'db',name:'registry'}],buckets:[{name:'files',location:'WEUR'},{name:'other',location:'ENAM'}],partial:false});
});

test('Storage inventory cannot claim completeness after a page cap or repeated cursor',async()=>{
 const full=await collectStorageInventory({...storage,maxPages:1,fetcher:async url=>url.includes('/d1/')?ok({result:Array(100).fill({uuid:'db',name:'registry'})}):ok({result:{buckets:[]}})});
 assert.equal(full.partial,true);
 let calls=0;
 const repeated=await collectStorageInventory({...storage,fetcher:async url=>{
  calls++;return url.includes('/d1/')?ok({result:[]}):ok({result:{buckets:[]},result_info:{cursor:'same'}});
 }});
 assert.equal(repeated.partial,true);
 assert.equal(calls,3);
});
