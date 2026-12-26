export function createApplicationGrantResolver(db,now=Date.now){
 return async subject=>{
  if(typeof subject!=='string'||!subject||subject.length>256)throw new Error('Invalid subject');
  const time=now();
  if(!Number.isSafeInteger(time))throw new Error('Invalid time');
  const result=await db.prepare('SELECT app_id AS appId FROM construction_access_grant WHERE subject=? AND revoked_at IS NULL AND granted_at<=? AND expires_at>? ORDER BY app_id LIMIT 1001').bind(subject,time,time).all();
  const rows=result.results;
  if(!Array.isArray(rows)||rows.length>1000)throw new Error('Grant inventory unavailable');
  return rows.map(row=>row.appId);
 };
}
