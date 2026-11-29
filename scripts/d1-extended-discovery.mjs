export async function extendedDiscovery({account,token,environments=[],fetcher=fetch}){
 if(!/^[a-f0-9]{32}$/.test(account)||typeof token!=='string'||!token.trim()||!Array.isArray(environments))throw Error('Invalid discovery inputs');
 const base='https://api.cloudflare.com/client/v4/accounts/'+account;
 const valid=s=>typeof s==='string'&&/^[a-z0-9-]{1,63}$/.test(s);
 const get=async path=>{const r=await fetcher(base+path,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Provider HTTP '+r.status);const b=await r.json();if(b.success!==true)throw Error('Provider rejected request');return b;};
 const bindings=[],issues=[],projects=new Set();
 for(let page=1;page<=1000;page++){
 const b=await get('/pages/projects?page='+page+'&per_page=100');
 if(!Array.isArray(b.result))throw Error('Invalid Pages list');
 for(const p of b.result){
 if(!valid(p.name)||projects.has(p.name))throw Error('Invalid project identity');
 projects.add(p.name);
 for(const env of ['production','preview']){
 const cfg=p.deployment_configs?.[env];
 if(!cfg){issues.push('Missing Pages config: '+p.name+'/'+env);continue;}
 for(const [binding,d] of Object.entries(cfg.d1_databases??{})){
 if(typeof d.id!=='string')throw Error('Invalid Pages binding');
 bindings.push({kind:'pages',name:p.name,environment:env,binding,uuid:d.id});
 }
 }
 }
 if(!b.result_info){issues.push('Pages pagination unverified');break;}
 if(b.result_info.page!==page||!Number.isInteger(b.result_info.total_pages)||b.result_info.total_pages<0)throw Error('Invalid Pages pagination');
 if(page>=b.result_info.total_pages)break;
 if(page===1000)throw Error('Pagination limit');
 }
 for(const e of environments){
 if(!valid(e.service)||!valid(e.environment))throw Error('Invalid environment identity');
 try{const b=await get('/workers/services/'+e.service+'/environments/'+e.environment+'/settings');
 if(!Array.isArray(b.result?.bindings))throw Error('Missing settings');
 for(const d of b.result.bindings.filter(x=>x.type==='d1')){if(typeof d.id!=='string'||typeof d.name!=='string')throw Error('Invalid binding');bindings.push({kind:'service',name:e.service,environment:e.environment,binding:d.name,uuid:d.id});}
 }catch{issues.push('Unreadable service environment: '+e.service+'/'+e.environment);}
 }
 return {account,bindings,projects:[...projects],issues,accountCoverageComplete:false,limitations:['Named service environments only; historical deployments and dispatch namespaces not verified']};
}
