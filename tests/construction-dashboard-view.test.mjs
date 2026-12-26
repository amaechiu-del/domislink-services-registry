import test from 'node:test';
import assert from 'node:assert/strict';
import {filterDashboard} from '../lib/construction-dashboard-view.mjs';
test('filters actual matching IDs without changing source reports',()=>{
 const summary={apps:[{appId:'school',report:{built:['lesson'],outstanding:['quiz','exam'],blocked:['exam']}}]};
 assert.deepEqual(filterDashboard(summary,{status:'blocked'})[0].matchingIds,['exam']);
 assert.deepEqual(filterDashboard(summary,{status:'outstanding',search:'quiz'})[0].matchingIds,['quiz']);
 assert.deepEqual(filterDashboard(summary,{status:'built',search:'exam'}),[]);
 assert.equal(summary.apps[0].report.outstanding.length,2);
 assert.throws(()=>filterDashboard(summary,{status:'unknown'}),/Invalid/);
});
