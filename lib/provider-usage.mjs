export async function readProviderUsage(db, providerId, now=Date.now()) {
 if(typeof providerId!=='string'|| !/^[a-z0-9][a-z0-9-]{0,63}$/.test(providerId)||!Number.isSafeInteger(now)) throw new Error('Invalid query');
 const row=await db.prepare("SELECT provider_id AS providerId, remaining_requests AS remainingRequests, window_start AS windowStart, window_end AS windowEnd, enabled, billing_disabled AS billingDisabled, external_cost_micros AS externalCostMicros, verified_until AS verifiedUntil FROM provider_quota WHERE provider_id=?").bind(providerId).first();
 if(!row)return {status:'unknown'};
 const available=row.enabled===1&&row.billingDisabled===1&&row.externalCostMicros===0&&row.verifiedUntil>now&&row.windowStart<=now&&row.windowEnd>now&&row.remainingRequests>0;
 return {providerId:row.providerId,status:available?'available':'unavailable',remainingRequests:row.remainingRequests,windowStart:row.windowStart,windowEnd:row.windowEnd};
}
