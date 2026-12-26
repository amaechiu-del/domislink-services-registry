export function renderDashboard(root,data,onSelect){
 const doc=root.ownerDocument;
 const node=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 const section=doc.createElement('section');
 section.append(node('h2','Construction reports'));
 if(data.partial)section.append(node('p','Partial application inventory. Select applications to inspect additional records.'));
 if(!data.apps.length)section.append(node('p','No matching construction records.'));
 for(const app of data.apps){
  const article=doc.createElement('article');
  article.append(node('h3',app.appId));
  const r=app.report;
  article.append(node('p','Total: '+r.total+' | Built: '+r.built.length+' | Outstanding: '+r.outstanding.length+' | Blocked: '+r.blocked.length));
  const list=doc.createElement('ul');
  for(const id of app.matchingIds){
 const li=node('li',id+' — '+(r.blocked.includes(id)?'Blocked or failed':r.built.includes(id)?'Built':'Outstanding'));
 if(onSelect){const button=node('button','Inspect evidence');button.type='button';button.setAttribute('aria-label','Inspect evidence for '+id);button.addEventListener('click',()=>onSelect(app.appId,id));li.append(button);}
 list.append(li);
 }
  article.append(list);section.append(article);
 }
 root.replaceChildren(section);
}
