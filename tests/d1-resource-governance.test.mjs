import test from 'node:test';
import assert from 'node:assert/strict';
import {assessD1} from '../scripts/d1-resource-governance.mjs';
const now=1000000;
const id=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const fixture=()=>({observedAt:now,complete:true,requested:2,quota:{plan:'free',verified:true,databaseLimit:10,storageHeadroomVerified:true,operationHeadroomVerified:true},databases:[1,2].map(n=>({uuid:id(n),name:'fixture-'+n,classification:'non-sensitive',environment:'staging'})),bindings:[1,2].map(n=>({uuid:id(n),owner:'fixture'}))});
test('review only even with capacity',()=>{const r=assessD1(fixture(),now);assert.equal(r.capacityReview,'eligible-for-independent-review');assert.equal(r.executionAuthorized,false);assert.equal(r.candidates.length,1)});
for(const [name,mutate] of Object.entries({stale:p=>p.observedAt=0,future:p=>p.observedAt=now+1,incomplete:p=>p.complete=false,quota:p=>p.quota.verified=false,paid:p=>p.quota.plan='paid',capacity:p=>p.quota.databaseLimit=3,duplicate:p=>p.databases.push({...p.databases[0]}),unowned:p=>p.bindings.pop(),shared:p=>p.bindings.push({uuid:id(1),owner:'other'}),unknown:p=>p.bindings.push({uuid:id(9),owner:'other'})}))test(name+' blocks capacity review',()=>{const p=fixture();mutate(p);assert.equal(assessD1(p,now).capacityReview,'blocked')});
for(const [name,mutate] of Object.entries({sensitive:p=>p.databases[0].classification='identity',production:p=>p.databases[0].environment='production',pay:p=>p.databases[0].name='pay-fixture',unknown:p=>delete p.databases[0].classification,differentOwner:p=>p.bindings[0].owner='other'}))test(name+' excludes consolidation',()=>{const p=fixture();mutate(p);assert.equal(assessD1(p,now).candidates.length,0)});
