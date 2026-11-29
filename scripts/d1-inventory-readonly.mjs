const base='https://api.cloudflare.com/client/v4';
export async function readInventory({account,token,fetcher=fetch,clock=Date.now}){
 if(!/^[a-f0-9]{32}$/.test(account)||typeof token!=='string'||!token.trim())throw Error('Account and read token required');
 const databases=[];
 for(let page=1;page<=1000;page++){
 const url=base+'/accounts/'+account+'/d1/database?page='+page+'&per_page=100';
 const response=await fetcher(url,{method:'GET',headers:{Authorization:'Bearer '+token},redirect:'error'});
 if(!response.ok)throw Error('Inventory HTTP '+response.status);
 const body=await response.json();
 if(body.success!==true||!Array.isArray(body.result)||body.result_info?.page!==page||!Number.isInteger(body.result_info?.total_pages)||body.result_info.total_pages<0)throw Error('Incomplete pagination');
 databases.push(...body.result.map(d=>({uuid:d.uuid,name:d.name})));
 if(page>=body.result_info.total_pages)return {account,observedAt:clock(),complete:true,source:'cloudflare-d1-api',databases};
 }
 throw Error('Pagination limit exceeded');
}
