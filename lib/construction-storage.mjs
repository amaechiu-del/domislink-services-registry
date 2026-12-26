import {constructionReport} from './construction-tracker.mjs';
const required={verified:['test'],'preview deployed':['test','preview'],'production deployed':['test','production'],completed:['test','review']};
export async function readConstructionReport(db, appId, identity) {
 if(!identity || !Array.isArray(identity.scopes)||!identity.scopes.includes('construction:read')||!Array.isArray(identity.appIds)||!identity.appIds.includes(appId)) throw new Error('Forbidden');
 if(typeof appId!=='string'||!appId||appId.length>128) throw new Error('Invalid application');
 const result=await db.prepare("SELECT i.id,i.status,e.kind,e.source_ref AS sourceRef FROM construction_item i LEFT JOIN construction_evidence e ON e.item_id=i.id WHERE i.app_id=? ORDER BY i.id,e.observed_at").bind(appId).all();
 const items=new Map();
 for(const row of result.results??[]){
  if(!items.has(row.id))items.set(row.id,{id:row.id,status:row.status,refs:[]});
  if(typeof row.sourceRef==='string'&&row.sourceRef.trim())items.get(row.id).refs.push(row);
 }
 return constructionReport([...items.values()].map(i=>({...i,evidence:(required[i.status]??[]).every(k=>i.refs.some(r=>r.kind===k))?i.refs.map(r=>r.sourceRef):[]})));
}
