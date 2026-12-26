import {renderDashboard} from './construction-dashboard-render.mjs';
export function createDashboardController({root,load,onSelect}){
 let active,revision=0;
 return {async refresh(filters={}){
  active?.abort();active=new AbortController();const current=++revision;
  root.setAttribute('aria-busy','true');
  try{const data=await load({...filters,signal:active.signal});if(current===revision)renderDashboard(root,data,onSelect);}
  catch{if(current===revision){const p=root.ownerDocument.createElement('p');p.setAttribute('role','alert');p.textContent='Dashboard unavailable. Check your sign-in and retry.';root.replaceChildren(p);}}
  finally{if(current===revision)root.setAttribute('aria-busy','false');}
 },dispose(){revision++;active?.abort();root.setAttribute('aria-busy','false');}};
}
