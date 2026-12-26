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
 form.append(search,status,submit);root.replaceChildren(heading,form,results);
 const controller=createDashboardController({root:results,load:createDashboardClient({getAccessToken,fetcher})});
 const refresh=()=>controller.refresh({search:search.value,status:status.value});
 const onSubmit=e=>{e.preventDefault();void refresh();};
 form.addEventListener('submit',onSubmit);status.addEventListener('change',refresh);
 void refresh();
 return ()=>{controller.dispose();form.removeEventListener('submit',onSubmit);status.removeEventListener('change',refresh);root.replaceChildren();root.classList.remove('domislink-construction');};
}
