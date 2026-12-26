export function cloudflareEvidenceLink({accountId,project,deploymentId,kind,environment},approvedProjects){
 if(!['preview','production'].includes(environment)||!/^[a-f0-9]{32}$/.test(accountId)||typeof project!=='string'||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(project)||!Array.isArray(approvedProjects)||!approvedProjects.some(p=>p.accountId===accountId&&p.project===project&&p.kind===kind&&p.environment===environment))return null;
 const base='https://dash.cloudflare.com/'+accountId;
 if(kind==='pages'&&typeof deploymentId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(deploymentId))return {label:'Pages project deployments',url:base+'/pages/view/'+project, deploymentId};
 if(kind==='worker'&&typeof deploymentId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(deploymentId))return {label:'Worker project',url:base+'/workers/services/view/'+project, deploymentId};
 return null;
}
