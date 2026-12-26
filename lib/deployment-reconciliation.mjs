export function reconcileDeployment({sha,ci,observations,environment='preview',partial=true}) {
 if(typeof sha!=='string'||!/^[a-f0-9]{40}$/.test(sha)||!['preview','production'].includes(environment)||!Array.isArray(observations))throw new Error('Invalid reconciliation input');
 const matches=observations.filter(d=>d.commit===sha&&d.environment===environment);
 const successful=matches.filter(d=>d.stage==='deploy'&&d.status==='success');
 return {sha,environment,ci:ci==='success'?'passed':ci==='failure'?'failed':'unverified',deployment:successful.length?'observed-success':matches.length?'observed-not-verified':partial?'unknown':'not-observed',deploymentIds:successful.map(d=>d.id),hostedAcceptance:'unverified'};
}
