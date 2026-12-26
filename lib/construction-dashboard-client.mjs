export function createDashboardClient({getAccessToken,fetcher=fetch}){
 if(typeof getAccessToken!=='function')throw new Error('SSO token provider required');
 return async ({apps=[],status='all',search='',signal}={})=>{
  if(!Array.isArray(apps)||apps.length>100||apps.some(a=>typeof a!=='string'||!a||a.length>128)||!['all','built','outstanding','blocked'].includes(status)||typeof search!=='string'||search.length>128)throw new Error('Invalid filters');
  const token=await getAccessToken();
  if(typeof token!=='string'||!token||/[\r\n]/.test(token))throw new Error('Sign-in required');
  const params=new URLSearchParams({status,search});
  for(const app of new Set(apps))params.append('app',app);
  const response=await fetcher('/v1/construction/dashboard?'+params,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'same-origin',redirect:'error',signal});
  if(!response.ok)throw new Error('Dashboard request failed: '+response.status);
  const data=await response.json();
  if(!Array.isArray(data.apps)||!Number.isFinite(data.observedAt))throw new Error('Invalid dashboard response');
  return data;
 };
}
