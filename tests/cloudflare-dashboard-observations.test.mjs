import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardDeploymentObservations as summarize} from '../lib/cloudflare-dashboard-observations.mjs';
test('deployment observations are scoped and acceptance stays unverified',()=>{
 const target={accountId:'a'.repeat(32),kind:'worker',project:'registry',environment:'preview',deploymentId:'12345678-1234-1234-1234-123456789abc'};
 const rows=summarize([{...target,hostedAcceptance:'verified',secret:'hidden'},{...target,environment:'production'},null],[target]);
 assert.equal(rows.length,1);assert.equal(rows[0].hostedAcceptance,'unverified');assert.equal('secret' in rows[0],false);
 assert.throws(()=>summarize(Array(1001).fill(target),[target]),/Invalid/);
});
