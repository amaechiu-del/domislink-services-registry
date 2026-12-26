import {dashboardSummary} from './construction-dashboard-summary.mjs';
import {filterDashboard} from './construction-dashboard-view.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleDashboard(request,{db,identity}){
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!identity?.scopes?.includes('construction:read')||!Array.isArray(identity.appIds))return json({error:'Forbidden'},403);
 const url=new URL(request.url),appIds=url.searchParams.getAll('app');
 const status=url.searchParams.get('status')??'all',search=url.searchParams.get('search')??'';
 if(appIds.length>100||search.length>128||!['all','built','outstanding','blocked'].includes(status)||appIds.some(id=>!id||id.length>128))return json({error:'Invalid filter'},400);
 if(!appIds.every(id=>identity.appIds.includes(id)))return json({error:'Forbidden'},403);
 try{
  const summary=await dashboardSummary(db,identity,appIds.length?appIds:identity.appIds.slice(0,100));
  return json({observedAt:summary.observedAt,partial:!appIds.length&&identity.appIds.length>100,apps:filterDashboard(summary,{status,search})});
 }catch{return json({error:'Dashboard unavailable'},503);}
}
