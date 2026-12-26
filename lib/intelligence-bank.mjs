export const BANK_TYPES = Object.freeze(['knowledge','questions','code','templates','prompts','languages','graphics','voice','formulas','workflows','intelligence','verification']);
export function retrieveIntelligence(records, query, now = Date.now()) {
  if (!Array.isArray(records) || !query || !BANK_TYPES.includes(query.bank) ||
      typeof query.tenantId !== 'string' || !query.tenantId || typeof query.key !== 'string' ||
      !query.key || typeof query.version !== 'string' || !query.version ||
      typeof query.language !== 'string' || !query.language) return [];
  return records.filter(r => r && r.bank === query.bank && r.key === query.key &&
    r.version === query.version && r.language === query.language &&
    (r.tenantId === query.tenantId || (r.tenantId === null && r.visibility === 'shared')) &&
    r.status === 'validated' && r.licenseApproved === true &&
    typeof r.provenance === 'string' && r.provenance.trim().length > 0 &&
    Number.isFinite(r.reviewUntil) && r.reviewUntil > now && r.value != null)
    .sort((a,b)=>Number(b.tenantId === query.tenantId)-Number(a.tenantId === query.tenantId));
}
export function bankHandler(records, trustedTenantId, now = Date.now) {
  return async query => {
    const record = retrieveIntelligence(records,{...query,tenantId:trustedTenantId},now())[0];
    return record ? {status:'success',value:record.value} : {status:'miss'};
  };
}
