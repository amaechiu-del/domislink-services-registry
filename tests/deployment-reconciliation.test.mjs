import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileDeployment} from '../lib/deployment-reconciliation.mjs';
import {reminderCandidates} from '../lib/construction-reminders.mjs';
test('exact commit and environment required; hosted acceptance stays unknown',()=>{
 const sha='a'.repeat(40),d={id:'1',commit:sha,environment:'preview',stage:'deploy',status:'success'};
 const r=reconcileDeployment({sha,ci:'success',observations:[d]});assert.equal(r.deployment,'observed-success');assert.equal(r.hostedAcceptance,'unverified');
 assert.equal(reconcileDeployment({sha,observations:[d],environment:'production'}).deployment,'unknown');
});
test('reminders honor thresholds and stable deduplication keys',()=>{
 const h=3600000,items=[{id:'a',status:'building',updatedAt:0},{id:'b',status:'failed',updatedAt:0},{id:'c',status:'completed',updatedAt:0}];
 assert.deepEqual(reminderCandidates(items,24*h).map(x=>x.itemId),['b']);
 assert.equal(reminderCandidates(items,48*h)[0].reason,'stalled');
 assert.equal(reminderCandidates(items,48*h)[0].key,reminderCandidates(items,49*h)[0].key);
});
