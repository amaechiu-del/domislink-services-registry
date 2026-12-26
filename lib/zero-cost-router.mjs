import {eligibleProviders} from './zero-cost-policy.mjs';
export async function routeZeroCost({providers, handlers, reserve, request, now = Date.now}) {
  const attempts = [];
  for (const p of eligibleProviders(providers, now())) {
    if (!eligibleProviders([p], now()).length) continue;
    if (!Object.hasOwn(handlers, p.id) || typeof handlers[p.id] !== 'function') continue;
    if (p.kind === 'verified-free-tier') {
      if (typeof reserve !== 'function') continue;
      try { if (await reserve(p.id) !== true) continue; } catch { continue; }
    }
    try {
      const result = await handlers[p.id](request);
      if (result?.status === 'success' && result.value != null) return {status:'success',providerId:p.id,value:result.value,attempts};
      attempts.push({providerId:p.id,status:'unavailable'});
    } catch { attempts.push({providerId:p.id,status:'failed'}); }
  }
  return {status:'unavailable',attempts};
}
