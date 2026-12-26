import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDashboard} from '../lib/construction-dashboard-render.mjs';
const doc={createElement(tag){return {tag,ownerDocument:doc,children:[],attrs:{},events:{},textContent:'',append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v}}}};
test('evidence button selects exact application and batch',()=>{
 const root=doc.createElement('main');let selected;
 renderDashboard(root,{apps:[{appId:'app-a',matchingIds:['batch-b'],report:{total:1,built:[],outstanding:['batch-b'],blocked:[]}}]},(...args)=>{selected=args});
 const button=root.children[0].children[1].children[2].children[0].children[0];
 assert.equal(button.type,'button');assert.equal(button.attrs['aria-label'],'Inspect evidence for batch-b');
 button.events.click();assert.deepEqual(selected,['app-a','batch-b']);
});
