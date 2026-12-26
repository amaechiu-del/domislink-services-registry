const order = Object.freeze(['validated-banks','deterministic-rules','local-browser-inference','verified-free-tier']);
export function eligibleProviders(providers, now = Date.now()) {
  if (!Array.isArray(providers) || !Number.isFinite(now)) return [];
  return providers.filter(p => {
    if (!p || p.enabled !== true || p.authorized !== true || !order.includes(p.kind)) return false;
    if (p.externalCostMicros !== 0) return false;
    if (p.kind === 'verified-free-tier') {
      return p.billingDisabled === true && Number.isSafeInteger(p.remainingRequests) &&
        p.remainingRequests > 0 && Number.isFinite(p.verifiedUntil) && p.verifiedUntil > now;
    }
    return true;
  }).sort((a,b) => order.indexOf(a.kind)-order.indexOf(b.kind));
}
export function selectZeroCostProvider(providers, now = Date.now()) {
  const provider = eligibleProviders(providers, now)[0];
  return provider ? {status:'eligible',providerId:provider.id} : {status:'unavailable',reason:'No authorized zero-cost capacity'};
}
