export async function collectPagesDeployments({accountId,project,approvedProjects,token,fetcher=fetch}) {
 if(!/^[a-f0-9]{32}$/.test(accountId)||typeof project!=='string'||!/^[a-z0-9-]+$/.test(project)||!Array.isArray(approvedProjects)||!approvedProjects.some(p=>p.accountId===accountId&&p.project===project)||typeof token!=='string'||!token)throw new Error('Invalid deployment scope');
 const response=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+accountId+'/pages/projects/'+project+'/deployments?page=1&per_page=25',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('Deployment inventory unavailable');
 const data=await response.json();
 if(data.success!==true||!Array.isArray(data.result))throw new Error('Invalid deployment response');
 return {project,partial:!Number.isFinite(data.result_info?.total_count)||data.result_info.total_count>data.result.length,observations:data.result.map(d=>({id:d.id,environment:d.environment,status:d.latest_stage?.status,stage:d.latest_stage?.name,commit:d.deployment_trigger?.metadata?.commit_hash,createdAt:d.created_on}))};
}
