import {verifyOwnership} from './d1-signed-evidence.mjs';
import {createHash} from 'node:crypto';
export function readiness(scan,bundle,trust,now=Date.now()){
 const s=scan.snapshot;
 if(!s||s.authenticated!==false)throw Error('Missing snapshot');
 const {digest,authenticated,...body}=s;
 if(createHash('sha256').update(JSON.stringify(body)).digest('hex')!==digest)throw Error('Snapshot integrity mismatch');
 if(!Number.isSafeInteger(s.observedAt)||s.observedAt>now||now-s.observedAt>900000)throw Error('Stale snapshot');
 let ownership='not-reviewed';
 if(bundle){
 const verified=verifyOwnership({evidence:bundle.evidence,signatures:bundle.signatures,trust,account:s.account,snapshotDigest:digest,now});
 const ids=new Set(s.databases.map(d=>d.uuid.toLowerCase()));
 if(verified.claims.some(c=>!ids.has(c.uuid.toLowerCase())))throw Error('Claim outside snapshot');
 ownership=verified.claims.length===ids.size?'all-databases-dual-signed':'partial-dual-signed';
 }
 return {mode:'review-only',executionAuthorized:false,ready:false,ownership,accountCoverageComplete:false,quotaVerified:false,blockers:['Independent provider quota verification','Complete consumer coverage','Separate execution approval']};
}
export function redact(scan,gate){
 return {mode:'redacted-health',executionAuthorized:false,ready:false,databaseCount:scan.snapshot.databases.length,bindingCount:scan.snapshot.bindings.length,reportIntegrity:'snapshot-only',ownership:gate.ownership,accountCoverageComplete:false,quotaVerified:false};
}
