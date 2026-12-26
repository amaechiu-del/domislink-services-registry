import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareReview} from '../lib/intelligence-review.mjs';
import {persistReview} from '../lib/intelligence-review-storage.mjs';
const record={id:'r1',tenantId:'a',createdBy:'creator',visibility:'tenant',status:'draft'};
const identity={tenantId:'a',subject:'reviewer',scopes:['intelligence:review']};
const decision={licenseApproved:true,qualityApproved:true,evidence:'verified source',reviewUntil:200};
test('independent review accepted',()=>assert.equal(prepareReview(record,decision,identity,100).status,'validated'));
test('reject self review, cross tenant and expired evidence',()=>{
 assert.throws(()=>prepareReview(record,decision,{...identity,subject:'creator'},100));
 assert.throws(()=>prepareReview(record,decision,{...identity,tenantId:'b'},100));
 assert.throws(()=>prepareReview(record,{...decision,reviewUntil:100},identity,100));
});
test('conditional persistence rejects conflict',async()=>{
 const db={prepare(sql){return {bind(){return {first:async()=>record,run:async()=>({meta:{changes:0}})}}}}};
 await assert.rejects(persistReview(db,'r1',decision,identity,100),/Review conflict/);
});
