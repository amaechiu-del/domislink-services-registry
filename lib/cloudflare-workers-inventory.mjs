export async function collectWorkerDeployments({accountId,worker,approvedWorkers,token,fetcher=fetch}) {
 if(typeof accountId!=='string'||!/^[a-f0-9]{32}$/.test(accountId)||typeof worker!=='string'||!/^[a-z0-9-]+$/.test(worker)||!Array.isArray(approvedWorkers)||!approvedWorkers.some(w=>w.accountId===accountId&&w.worker===worker)||typeof token!=='string'||!token)throw new Error('Invalid Worker scope');
 const response=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+accountId+'/workers/scripts/'+worker+'/deployments',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('Worker deployments unavailable');
 const data=await response.json();
 if(data.success!==true||!Array.isArray(data.result?.deployments))throw new Error('Invalid Worker deployment response');
 return {worker,observations:data.result.deployments.map(d=>({id:d.id,createdAt:d.created_on,strategy:d.strategy,versions:Array.isArray(d.versions)?d.versions.map(v=>({id:v.version_id,percentage:v.percentage})):[]})),completeness:'unverified'};
}
