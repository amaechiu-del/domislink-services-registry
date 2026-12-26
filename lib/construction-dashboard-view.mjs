export function filterDashboard(summary,{appId,status,search=''}={}){
 if(!Array.isArray(summary?.apps)||typeof search!=='string'||search.length>128)throw new Error('Invalid dashboard filter');
 const needle=search.trim().toLowerCase();
 return summary.apps.filter(app=>(!appId||app.appId===appId)&&(!needle||app.appId.toLowerCase().includes(needle))).map(app=>({appId:app.appId,report:app.report,...(status?{requestedStatus:status}:{})}));
}
