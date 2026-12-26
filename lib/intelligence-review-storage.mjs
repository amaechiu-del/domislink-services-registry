import {prepareReview} from './intelligence-review.mjs';
export async function persistReview(db, recordId, decision, identity, now = Date.now()) {
  if (!identity?.tenantId || !identity.subject || !Array.isArray(identity.scopes) || !identity.scopes.includes('intelligence:review')) throw new Error('Forbidden');
  const record = await db.prepare("SELECT id,tenant_id AS tenantId,created_by AS createdBy,visibility,status FROM intelligence_bank WHERE id=? AND tenant_id=?").bind(recordId,identity.tenantId).first();
  const review = prepareReview(record,decision,identity,now);
  const result = await db.prepare("UPDATE intelligence_bank SET status='validated',license_approved=1,review_until=?,reviewer=?,review_evidence=?,reviewed_at=? WHERE id=? AND tenant_id=? AND visibility='tenant' AND status='draft' AND created_by=? AND created_by<>?").bind(review.reviewUntil,review.reviewer,review.evidence,review.reviewedAt,recordId,identity.tenantId,record.createdBy,identity.subject).run();
  if (result.meta?.changes !== 1) throw new Error('Review conflict');
  return {id:recordId,status:'validated'};
}
