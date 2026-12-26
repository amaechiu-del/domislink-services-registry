export async function discoverRepositories({token,owners,maxPages=20,fetcher=fetch}) {
 if(typeof token!=='string'||!token||!Array.isArray(owners)||!owners.length||!owners.every(o=>typeof o==='string'&&/^[a-zA-Z0-9-]+$/.test(o))||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>100)throw new Error('Invalid inventory configuration');
 const allowed=new Set(owners.map(o=>o.toLowerCase())), records=new Map();
 for(let page=1;page<=maxPages;page++){
  const response=await fetcher('https://api.github.com/user/repos?per_page=100&sort=full_name&direction=asc&page='+page,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('Repository inventory unavailable');
  const rows=await response.json();
  if(!Array.isArray(rows))throw new Error('Invalid inventory response');
  for(const r of rows){
   if(!Number.isSafeInteger(r.id)||typeof r.full_name!=='string'||!allowed.has(r.owner?.login?.toLowerCase())||r.full_name.split('/')[0].toLowerCase()!==r.owner.login.toLowerCase())continue;
   records.set(r.id,{id:r.id,repository:r.full_name,defaultBranch:r.default_branch,archived:r.archived===true,private:r.private===true});
  }
  if(rows.length<100)return {repositories:[...records.values()],partial:false};
 }
 return {repositories:[...records.values()],partial:true};
}
