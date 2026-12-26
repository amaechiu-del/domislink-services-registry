import test from 'node:test';
import assert from 'node:assert/strict';
import {ingestDraft} from '../lib/intelligence-ingestion.mjs';
const input={bank:'knowledge',key:'algebra',version:'1',language:'en',provenance:'source',value:'answer',tenantId:'other',status:'validated',licenseApproved:true};
const identity={subject:'creator-a',tenantId:'school-a',scopes:['intelligence:write']};
test('force trusted tenant and draft state',async()=>{
 let sql,args;const db={prepare(s){sql=s;return {bind(...a){args=a;return {run:async()=>({success:true})}}}}};
 const r=await ingestDraft(db,input,identity);assert.equal(r.status,'draft');assert.equal(args[6],'school-a');assert.equal(args[1],'creator-a');assert.match(sql,/'tenant','draft',0/);
});
test('reject unauthorized and oversized inputs',async()=>{
 await assert.rejects(ingestDraft(null,input,{tenantId:'a',scopes:[]}),/Forbidden/);
 await assert.rejects(ingestDraft(null,{...input,value:'x'.repeat(65537)},identity),/Invalid content/);
});
