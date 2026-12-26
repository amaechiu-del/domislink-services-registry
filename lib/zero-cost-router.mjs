import {eligibleProviders} from './zero-cost-policy.mjs';
export async function routeZeroCost({providers, handlers, reserve, request, now = Date.now,audit}) {
  const attempts = [];
  for (const p of eligibleProviders(providers, now())) {
    if (!eligibleProviders([p], now()).length) continue;
    if (!Object.hasOwn(handlers, p.id) || typeof handlers[p.id] !== 'function') continue;
    // Accounting errors propagate instead of triggering another provider call.
    if(audit)await audit.begin(p);
    let reserved=false;
    if (p.kind === 'verified-free-tier') {
      try { reserved=typeof reserve==='function' && await reserve(p.id)===true; } catch {}
      if(!reserved){if(audit)await audit.finish(p,'quota-denied',false);continue;}
    }
    let result,status;
    try {
      result=await handlers[p.id](request);
      status=result?.status==='success'&&result.value!=null?'success':'unavailable';
    } catch {status='failed';}
    if(audit)await audit.finish(p,status,reserved);
    if(status==='success')return {status:'success',providerId:p.id,value:result.value,attempts};
    attempts.push({providerId:p.id,status});
  }
  return {status:'unavailable',attempts};
}
