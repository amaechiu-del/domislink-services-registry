import {BANK_TYPES} from './intelligence-bank.mjs';
export async function ingestDraft(db, input, identity) {
  if (!identity || typeof identity.tenantId !== 'string' || !identity.tenantId || typeof identity.subject !== 'string' || !identity.subject || !Array.isArray(identity.scopes) || !identity.scopes.includes('intelligence:write')) throw new Error('Forbidden');
  if (!input || !BANK_TYPES.includes(input.bank)) throw new Error('Invalid bank');
  for (const field of ['key','version','language','provenance']) {
    if (typeof input[field] !== 'string' || !input[field].trim() || input[field].length > (field==='provenance'?2048:256)) throw new Error('Invalid metadata');
  }
  const value = JSON.stringify(input.value);
  if (typeof value !== 'string' || input.value == null || new TextEncoder().encode(value).length > 65536) throw new Error('Invalid content');
  const id = crypto.randomUUID();
  await db.prepare("INSERT INTO intelligence_bank (id,created_by,bank,lookup_key,version,language,tenant_id,visibility,status,license_approved,provenance,review_until,value_json) VALUES (?,?,?,?,?,?,?,'tenant','draft',0,?,0,?)").bind(id,identity.subject,input.bank,input.key,input.version,input.language,identity.tenantId,input.provenance,value).run();
  return {id,status:'draft'};
}
