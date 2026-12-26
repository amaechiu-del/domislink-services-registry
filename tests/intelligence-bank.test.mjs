import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveIntelligence,bankHandler} from '../lib/intelligence-bank.mjs';
const q={bank:'knowledge',key:'algebra',version:'1',language:'en',tenantId:'school-a'};
const r={...q,status:'validated',licenseApproved:true,provenance:'reviewed curriculum',reviewUntil:200,value:'answer'};
test('retrieve validated exact match',()=>assert.equal(retrieveIntelligence([r],q,100).length,1));
test('reject cross-tenant, stale, unlicensed, unvalidated and wrong version',()=>{
 for(const change of [{tenantId:'school-b'},{reviewUntil:100},{licenseApproved:false},{status:'draft'},{version:'2'},{provenance:''}]) assert.equal(retrieveIntelligence([{...r,...change}],q,100).length,0);
});
test('explicit shared record allowed, tenant record preferred',()=>assert.equal(retrieveIntelligence([{...r,tenantId:null,visibility:'shared'},r],q,100)[0].tenantId,'school-a'));
test('handler overrides caller tenant with trusted tenant',async()=>assert.equal((await bankHandler([{...r,tenantId:'school-b'}],'school-a',()=>100)({...q,tenantId:'school-b'})).status,'miss'));
