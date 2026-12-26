import {handleDashboard} from './construction-dashboard-api.mjs';
export function createDashboardRoute({verifyIdentity,resolveApplicationGrants,db}){
 if(typeof verifyIdentity!=='function'||typeof resolveApplicationGrants!=='function'||!db)throw new Error('Trusted dashboard dependencies required');
 return async request=>{
  if(new URL(request.url).pathname!=='/v1/construction/dashboard')return null;
  const deny=(status)=>Response.json({error:status===401?'Unauthorized':'Forbidden'},{status,headers:{'Cache-Control':'no-store'}});
  let verified;
  try{verified=await verifyIdentity(request);}catch{return deny(401);}
  if(typeof verified?.subject!=='string'||!verified.subject||!Array.isArray(verified.scopes)||!verified.scopes.includes('construction:read'))return deny(403);
  let grants;
  try{grants=await resolveApplicationGrants(verified.subject);}catch{return deny(403);}
  if(!Array.isArray(grants)||!grants.every(id=>typeof id==='string'&&id.length>0&&id.length<=128))return deny(403);
  return handleDashboard(request,{db,identity:{scopes:['construction:read'],appIds:[...new Set(grants)]}});
 };
}
