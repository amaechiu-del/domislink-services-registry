export function createApplicationGrantResolver(db,now=Date.now){
 if(!db?.prepare)throw new Error('Grant storage required');
 return async subject=>{
  if(typeof subject!=='string'||!subject||subject.length>256)throw new Error('Invalid subject');
  const time=now();
  if(!Number.isSafeInteger(time))throw new Error('Invalid clock');
  const result=await db.prepare('SELECT app_id AS appId FROM construction_application_grant WHERE subject=? AND revoked_at IS NULL AND expires_at>? ORDER BY app_id LIMIT 1001').bind(subject,time).all();
  if(!Array.isArray(result.results)||result.results.length>1000)throw new Error('Grant inventory unavailable or exceeds limit');
  return result.results.map(row=>row.appId);
 };
}
