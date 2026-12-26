import {createEvidenceClient,renderEvidence} from './construction-evidence-client.mjs';
import {createDashboardClient} from './construction-dashboard-client.mjs';
import {createDashboardController} from './construction-dashboard-controller.mjs';
export function mountConstructionDashboard(root,{getAccessToken,fetcher}){
 root.classList.add('domislink-construction');
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const el=doc.createElement(tag);if(text)el.textContent=text;return el;};
 const heading=make('h1','DomisLink Central Control Centre');
 const form=make('form'),search=make('input'),status=make('select'),submit=make('button','Refresh reports'),results=make('section');
 search.type='search';search.maxLength=128;search.setAttribute('aria-label','Search applications or batches');
 status.setAttribute('aria-label','Construction status');
 for(const value of ['all','built','outstanding','blocked']){const option=make('option',value);option.value=value;status.append(option);}
 submit.type='submit';results.setAttribute('aria-live','polite');
 const evidence=make('section');evidence.setAttribute('aria-live','polite');
 let pending,revision=0;
 const clearEvidence=()=>{revision++;pending?.abort();evidence.replaceChildren();evidence.setAttribute('aria-busy','false');};
 const loadEvidence=createEvidenceClient({getAccessToken,fetcher});
 const onSelect=async(app,id)=>{
 clearEvidence();const current=revision;pending=new AbortController();
 evidence.setAttribute('aria-busy','true');evidence.append(make('h2','Evidence: '+id),make('p','Loading evidence…'));
 try{const data=await loadEvidence(app,id,pending.signal);if(current===revision){renderEvidence(evidence,data);evidence.setAttribute('aria-label','Evidence for '+app+' / '+id);}}
 catch{if(current===revision)evidence.replaceChildren(make('p','Evidence unavailable. Retry selection.'));}
 finally{if(current===revision)evidence.setAttribute('aria-busy','false');}
 };
 form.append(search,status,submit);root.replaceChildren(heading,form,results,evidence);
 const controller=createDashboardController({root:results,onSelect,load:createDashboardClient({getAccessToken,fetcher})});
 const refresh=()=>{clearEvidence();return controller.refresh({search:search.value,status:status.value});};
 const onSubmit=e=>{e.preventDefault();void refresh();};
 form.addEventListener('submit',onSubmit);status.addEventListener('change',refresh);
 void refresh();
 return ()=>{clearEvidence();controller.dispose();form.removeEventListener('submit',onSubmit);status.removeEventListener('change',refresh);root.replaceChildren();root.classList.remove('domislink-construction');};
}
