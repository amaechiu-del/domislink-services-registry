import {readConstructionReport} from './construction-storage.mjs';
export async function dashboardSummary(db,identity,appIds){
 if(!Array.isArray(appIds)||appIds.length>100||!identity?.scopes?.includes('construction:read')||!Array.isArray(identity.appIds)||!appIds.every(id=>typeof id==='string'&&identity.appIds.includes(id)))throw new Error('Dashboard access denied');
 const apps=[];
 for(const appId of new Set(appIds)){
  const report=await readConstructionReport(db,appId,identity);
  apps.push({appId,report});
 }
 return {apps,observedAt:Date.now()};
}
