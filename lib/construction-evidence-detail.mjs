import {constructionEvidenceLink} from './construction-evidence-links.mjs';
export async function readConstructionEvidence(db,identity,{appId,itemId,approvedRepositories}){
 if(!identity?.scopes?.includes('construction:read')||!Array.isArray(identity.appIds)||!identity.appIds.includes(appId))throw new Error('Forbidden');
 if(typeof appId!=='string'||!appId||appId.length>128||typeof itemId!=='string'||!itemId||itemId.length>256||!Array.isArray(approvedRepositories))throw new Error('Invalid evidence request');
 const result=await db.prepare('SELECT e.kind,e.source_ref AS sourceRef,e.observed_at AS observedAt FROM construction_evidence e JOIN construction_item i ON i.id=e.item_id WHERE i.app_id=? AND i.id=? ORDER BY e.observed_at DESC,e.id LIMIT 101').bind(appId,itemId).all();
 if(!Array.isArray(result.results))throw new Error('Evidence unavailable');
 return {appId,itemId,partial:result.results.length>100,evidence:result.results.slice(0,100).map(row=>({kind:row.kind,observedAt:row.observedAt,link:constructionEvidenceLink(row.kind,row.sourceRef,approvedRepositories)}))};
}
