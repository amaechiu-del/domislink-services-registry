import {BANK_TYPES,retrieveIntelligence} from './intelligence-bank.mjs';
export function createIntelligenceBankStorage(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Existing D1 binding required');
  return {async retrieve(query, trustedTenantId, now = Date.now()) {
    if (!query || !BANK_TYPES.includes(query.bank) || typeof trustedTenantId !== 'string' || !trustedTenantId ||
      !['key','version','language'].every(k=>typeof query[k]==='string' && query[k].length>0 && query[k].length<=256)) return [];
    const result = await db.prepare("SELECT bank, lookup_key AS key, version, language, tenant_id AS tenantId, visibility, status, license_approved AS licenseApproved, provenance, review_until AS reviewUntil, value_json AS valueJson FROM intelligence_bank WHERE bank=? AND lookup_key=? AND version=? AND language=? AND (tenant_id=? OR (tenant_id IS NULL AND visibility='shared')) AND status='validated' AND license_approved=1 AND review_until>? ORDER BY CASE WHEN tenant_id=? THEN 0 ELSE 1 END LIMIT 20").bind(query.bank,query.key,query.version,query.language,trustedTenantId,now,trustedTenantId).all();
    const records = (result.results || []).flatMap(r=>{try{return [{...r,licenseApproved:r.licenseApproved===1,value:JSON.parse(r.valueJson)}]}catch{return []}});
    return retrieveIntelligence(records,{...query,tenantId:trustedTenantId},now);
  }};
}
