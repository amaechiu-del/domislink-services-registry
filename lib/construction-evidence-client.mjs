export function createEvidenceClient({getAccessToken,fetcher=fetch}){
 return async (appId,itemId,signal)=>{
 if(typeof appId!=='string'||!appId||appId.length>128||typeof itemId!=='string'||!itemId||itemId.length>256)throw new Error('Invalid evidence selection');
 const token=await getAccessToken();
 if(typeof token!=='string'||!token||/[\r\n]/.test(token))throw new Error('Sign-in required');
 const response=await fetcher('/v1/construction/evidence?'+new URLSearchParams({app:appId,item:itemId}),{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'same-origin',redirect:'error',signal});
 if(!response.ok)throw new Error('Evidence unavailable');
 const data=await response.json();
 if(data.appId!==appId||data.itemId!==itemId||!Array.isArray(data.evidence))throw new Error('Invalid evidence response');
 return data;
 };
}
export function renderEvidence(root,data){
 const doc=root.ownerDocument,list=doc.createElement('ul');
 for(const row of data.evidence){
 const li=doc.createElement('li');li.textContent=String(row.kind)+' — '+String(row.observedAt);
 const url=row.link?.url;
 if(typeof url==='string'&&/^https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/(commit\/[a-f0-9]{40}|actions\/runs\/[0-9]+)$/.test(url)){
 const a=doc.createElement('a');a.href=url;a.textContent=' Inspect evidence';a.target='_blank';a.rel='noopener noreferrer';li.append(a);
 }
 list.append(li);
 }
 const p=doc.createElement('p');p.textContent=data.partial?'Additional evidence exists.':data.evidence.length?'Construction evidence':'No evidence recorded.';
 root.replaceChildren(p,list);
}
