export async function readWorkerBindings({account,token,workers,fetcher=fetch}){
 if(!/^[a-f0-9]{32}$/.test(account)||typeof token!=='string'||!token.trim()||!Array.isArray(workers))throw Error('Invalid binding request');
 const bindings=[],missing=[];
 for(const w of workers){
 if(!/^[a-z0-9-]{1,63}$/.test(w.worker)||typeof w.owner!=='string'||!w.owner)throw Error('Invalid worker');
 const r=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+account+'/workers/scripts/'+w.worker+'/settings',{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token}});
 if(!r.ok)throw Error('Worker settings HTTP '+r.status);
 const body=await r.json();
 if(body.success!==true||!Array.isArray(body.result?.bindings))throw Error('Incomplete settings');
 const actual=body.result.bindings.filter(b=>b.type==='d1');
 if(!actual.length)missing.push(w.worker);
 for(const b of actual){
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(b.id)||typeof b.name!=='string')throw Error('Invalid D1 binding');
 bindings.push({worker:w.worker,owner:w.owner,binding:b.name,uuid:b.id});
 }
 }
 return {bindings,missing,coverage:'selected-workers-only'};
}
export function compareBindings(inventory,manifest,observed){
 const byId=new Map(inventory.databases.map(d=>[d.uuid.toLowerCase(),d.name]));
 return observed.bindings.map(b=>{const expected=manifest.applications.filter(a=>a.owner===b.owner).map(a=>a.database);const database=byId.get(b.uuid.toLowerCase())??null;return {...b,database,status:database&&expected.includes(database)?'expected-name-match':'review-required'};});
}
