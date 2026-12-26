export function prepareReview(record, decision, identity, now = Date.now()) {
  if (!identity || !identity.tenantId || !identity.subject || !Array.isArray(identity.scopes) || !identity.scopes.includes('intelligence:review')) throw new Error('Forbidden');
  if (!record || record.tenantId !== identity.tenantId || record.visibility !== 'tenant' || record.status !== 'draft') throw new Error('Record unavailable');
  if (!record.createdBy || record.createdBy === identity.subject) throw new Error('Independent reviewer required');
  if (!decision || decision.licenseApproved !== true || decision.qualityApproved !== true || typeof decision.evidence !== 'string' || !decision.evidence.trim() || decision.evidence.length>2048 || !Number.isSafeInteger(decision.reviewUntil) || decision.reviewUntil<=now || decision.reviewUntil>now+366*86400000) throw new Error('Invalid review evidence');
  return {recordId:record.id,tenantId:identity.tenantId,expectedStatus:'draft',status:'validated',licenseApproved:true,reviewUntil:decision.reviewUntil,reviewer:identity.subject,evidence:decision.evidence,reviewedAt:now};
}
