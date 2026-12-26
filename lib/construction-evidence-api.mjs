import {readConstructionEvidence} from './construction-evidence-detail.mjs';
export async function handleConstructionEvidence(request,{db,identity,resolveApprovedRepositories}){
 const respond=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 if(request.method!=='GET')return respond(405,{error:'Method not allowed'});
 const params=new URL(request.url).searchParams,appId=params.get('app'),itemId=params.get('item');
 if(!identity?.scopes?.includes('construction:read')||!Array.isArray(identity.appIds)||!identity.appIds.includes(appId))return respond(403,{error:'Forbidden'});
 if(!appId||appId.length>128||!itemId||itemId.length>256||params.getAll('app').length!==1||params.getAll('item').length!==1)return respond(400,{error:'Invalid request'});
 try{
 const approvedRepositories=await resolveApprovedRepositories(appId);
 return respond(200,await readConstructionEvidence(db,identity,{appId,itemId,approvedRepositories}));
 }catch{return respond(503,{error:'Evidence unavailable'});}
}
