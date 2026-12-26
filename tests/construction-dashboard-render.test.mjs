import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDashboard} from '../lib/construction-dashboard-render.mjs';
import {createDashboardController} from '../lib/construction-dashboard-controller.mjs';
const doc={createElement(tag){return {tag,ownerDocument:doc,children:[],attrs:{},events:{},addEventListener(k,v){this.events[k]=v},textContent:'',append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attrs[k]=v}}}};
test('render uses literal text and shows partial inventory',()=>{
 const root=doc.createElement('main');
 renderDashboard(root,{partial:true,apps:[{appId:'<script>',matchingIds:['a'],report:{total:1,built:[],outstanding:['a'],blocked:[]}}]});
 assert.equal(root.children[0].children[2].children[0].textContent,'<script>');
});
test('stale response cannot overwrite latest dashboard',async()=>{
 const root=doc.createElement('main');let resolve;
 const c=createDashboardController({root,load:({search})=>search==='old'?new Promise(r=>{resolve=r}):Promise.resolve({apps:[],partial:false})});
 const old=c.refresh({search:'old'});await c.refresh({search:'new'});const latest=root.children[0];
 resolve({apps:[],partial:true});await old;assert.equal(root.children[0],latest);assert.equal(root.attrs['aria-busy'],'false');
});

test('evidence selection passes exact application and batch',()=>{
 const root=doc.createElement('main');let selection;
 renderDashboard(root,{apps:[{appId:'app-a',matchingIds:['batch-b'],report:{total:1,built:['batch-b'],outstanding:[],blocked:[]}}]},(...args)=>{selection=args});
 const button=root.children[0].children[1].children[2].children[0].children[0];
 assert.equal(button.tag,'button');assert.equal(button.type,'button');button.events.click();
 assert.deepEqual(selection,['app-a','batch-b']);
});
