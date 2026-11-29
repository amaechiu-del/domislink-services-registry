const base='https://api.cloudflare.com/client/v4/accounts/';
export async function discoverScripts({account,token,fetcher=fetch}){
 if(!/^[a-f0-9]{32}$/.test(account)||typeof token!=='string'||!token.trim())throw Error('Invalid account credentials');
 const get=async path=>{const r=await fetcher(base+account+path,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Cloudflare HTTP '+r.status);const b=await r.json();if(b.success!==true)throw Error('Provider rejected request');return b;};
 const names=new Set(),bindings=[],unreadable=[];
 let paginationVerified=false;
 for(let page=1;page<=1000;page++){
 const b=await get('/workers/scripts?page='+page+'&per_page=100');
 if(!Array.isArray(b.result))throw Error('Invalid script list');
 for(const s of b.result){if(!/^[a-z0-9-]{1,63}$/.test(s.id)||names.has(s.id))throw Error('Ambiguous script inventory');names.add(s.id);}
 if(!b.result_info)break;
 const p=b.result_info;
 if(p.page!==page||!Number.isInteger(p.total_pages)||p.total_pages<0)throw Error('Invalid pagination');
 if(page>=p.total_pages){paginationVerified=true;break;}
 if(page===1000)throw Error('Pagination limit');
 }
 for(const worker of names){
 try{
 const b=await get('/workers/scripts/'+worker+'/settings');
 if(!Array.isArray(b.result?.bindings))throw Error('Missing settings');
 const found=b.result.bindings.filter(x=>x.type==='d1').map(x=>{if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x.id)||typeof x.name!=='string')throw Error('Invalid binding');return {worker,binding:x.name,uuid:x.id.toLowerCase()};});
 bindings.push(...found);
 }catch{unreadable.push(worker);}
 }
 return {account,workers:[...names].sort(),bindings,unreadable,paginationVerified,scriptCoverageComplete:paginationVerified&&unreadable.length===0,accountCoverageComplete:false,limitations:['Pages, service environments, dispatch namespaces and external consumers not verified']};
}
export function driftReport({inventory,discovery,expected=[]}){
 if(inventory.account!==discovery.account)throw Error('Account mismatch');
 const ids=new Map(inventory.databases.map(d=>[d.uuid.toLowerCase(),d.name]));
 const actual=discovery.bindings.map(b=>({...b,database:ids.get(b.uuid)??null}));
 const drift=[];
 for(const e of expected){const matches=actual.filter(b=>b.worker===e.worker&&b.binding===e.binding);if(matches.length!==1||matches[0].database!==e.database)drift.push({worker:e.worker,binding:e.binding,status:'missing-or-mismatched'});}
 for(const b of actual)if(!expected.some(e=>e.worker===b.worker&&e.binding===b.binding&&e.database===b.database))drift.push({worker:b.worker,binding:b.binding,status:'unverified-ownership'});
 const unreferenced=inventory.databases.filter(d=>!actual.some(b=>b.uuid===d.uuid.toLowerCase())).map(d=>({name:d.name,status:'not-observed-in-scanned-bindings',deletionAuthorized:false}));
 return {mode:'plan-only',executionAuthorized:false,coverage:discovery.scriptCoverageComplete?'script-scan-complete':'partial',accountCoverageComplete:false,drift,unreferenced,unusedConfirmed:[],limitations:discovery.limitations};
}
