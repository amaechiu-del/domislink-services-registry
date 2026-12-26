export function filterDashboard(summary,{appId,status='all',search=''}={}){
 if(!Array.isArray(summary?.apps)||typeof search!=='string'||search.length>128||!['all','built','outstanding','blocked'].includes(status))throw new Error('Invalid dashboard filter');
 const needle=search.trim().toLowerCase();
 return summary.apps.filter(app=>!appId||app.appId===appId).map(app=>{
  const ids=status==='all'?[...new Set([...app.report.built,...app.report.outstanding])]:app.report[status];
  const matchingIds=ids.filter(id=>!needle||app.appId.toLowerCase().includes(needle)||id.toLowerCase().includes(needle));
  return {appId:app.appId,matchingIds,report:app.report};
 }).filter(app=>app.matchingIds.length>0);
}
