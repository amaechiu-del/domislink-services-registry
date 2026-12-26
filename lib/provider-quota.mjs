export function createQuotaReservation(db, now=Date.now) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Existing D1 binding required');
  return async providerId => {
    if (typeof providerId !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(providerId)) return false;
    const time=now();
    if (!Number.isSafeInteger(time)) return false;
    const result=await db.prepare("UPDATE provider_quota SET remaining_requests=remaining_requests-1 WHERE provider_id=? AND enabled=1 AND billing_disabled=1 AND external_cost_micros=0 AND verified_until>? AND window_start<=? AND window_end>? AND remaining_requests>0").bind(providerId,time,time,time).run();
    return result.meta?.changes===1;
  };
}
