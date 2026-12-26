import {cloudflareEvidenceLink} from './cloudflare-evidence-links.mjs';
export function dashboardDeploymentObservations(observations,approvedTargets){
 if(!Array.isArray(observations)||!Array.isArray(approvedTargets)||observations.length>1000)throw new Error('Invalid deployment observations');
 const rows=[];
 for(const observation of observations){
 if(!observation||typeof observation!=='object')continue;
 const link=cloudflareEvidenceLink(observation,approvedTargets);
 if(!link)continue;
 rows.push({project:observation.project,kind:observation.kind,environment:observation.environment,deploymentId:link.deploymentId,link:{label:link.label,url:link.url},hostedAcceptance:'unverified'});
 }
 return rows;
}
