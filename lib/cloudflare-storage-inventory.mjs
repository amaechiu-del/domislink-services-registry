export async function collectStorageInventory({accountId,approvedAccounts,token,maxPages=20,fetcher=fetch}) {
 if(typeof accountId!=='string'||!/^[a-f0-9]{32}$/.test(accountId)||!Array.isArray(approvedAccounts)||!approvedAccounts.includes(accountId)||typeof token!=='string'||!token||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>100)throw new Error('Invalid storage scope');
 const base='https://api.cloudflare.com/client/v4/accounts/'+accountId;
 const get=async path=>{
  const response=await fetcher(base+path,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('Storage inventory unavailable');
  const data=await response.json();if(data.success!==true)throw new Error('Invalid storage response');return data;
 };
 const databases=new Map(),buckets=new Map();let d1Complete=false,r2Complete=false;
 for(let page=1;page<=maxPages;page++){
  const d=await get('/d1/database?page='+page+'&per_page=100');
  if(!Array.isArray(d.result))throw new Error('Invalid D1 inventory');
  for(const x of d.result)if(typeof x.uuid==='string')databases.set(x.uuid,{id:x.uuid,name:x.name});
  if(d.result.length<100){d1Complete=true;break;}
 }
 let cursor='';
 for(let page=1;page<=maxPages;page++){
  const d=await get('/r2/buckets?per_page=100'+(cursor?'&cursor='+encodeURIComponent(cursor):''));
  if(!Array.isArray(d.result?.buckets))throw new Error('Invalid R2 inventory');
  for(const x of d.result.buckets)if(typeof x.name==='string')buckets.set(x.name,{name:x.name,location:x.location});
  const next=d.result_info?.cursor;
  if(!next){r2Complete=d.result.buckets.length<100;break;}
  if(next===cursor)break;cursor=next;
 }
 return {databases:[...databases.values()],buckets:[...buckets.values()],partial:!d1Complete||!r2Complete};
}
