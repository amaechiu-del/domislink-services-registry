import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../scripts/d1-history.mjs';
import {readiness,redact} from '../scripts/d1-readiness.mjs';
import {run} from '../scripts/d1-inventory-cli.mjs';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const account='a'.repeat(32),uuid='00000000-0000-0000-0000-000000000001';
function fixture(){const now=Date.now(),scan={snapshot:snapshot({account,observedAt:now,databases:[{uuid,name:'private-db'}],bindings:[]}),drift:[],unreferenced:[]};const evidence={version:1,account,snapshotDigest:scan.snapshot.digest,observedAt:now,claims:[{uuid,owner:'private-owner'}]},trust=[],signatures=[];for(const role of ['operator','reviewer']){const {publicKey,privateKey}=generateKeyPairSync('ed25519');trust.push({id:role,person:role,role,revoked:false,publicKey:publicKey.export({type:'spki',format:'pem'})});signatures.push({id:role,signature:sign(null,Buffer.from(JSON.stringify(evidence)),privateKey).toString('base64')});}return {scan,bundle:{evidence,signatures},trust};}
test('signed ownership never unlocks readiness',()=>{const {scan,bundle,trust}=fixture();const gate=readiness(scan,bundle,trust);assert.equal(gate.ownership,'all-databases-dual-signed');assert.equal(gate.ready,false);assert.equal(gate.executionAuthorized,false)});
test('redacted report omits identifiers and claims',()=>{const {scan,bundle,trust}=fixture();const r=JSON.stringify(redact(scan,readiness(scan,bundle,trust)));for(const secret of [account,uuid,'private-db','private-owner'])assert.ok(!r.includes(secret))});
test('tampered snapshot rejects',()=>{const {scan,bundle,trust}=fixture();scan.snapshot.databases[0].name='changed';assert.throws(()=>readiness(scan,bundle,trust))});
test('offline review CLI never calls provider',async()=>{const f=fixture(),dir=mkdtempSync(join(tmpdir(),'review-'));try{const paths=['scan','bundle','trust'].map(k=>{const p=join(dir,k);writeFileSync(p,JSON.stringify(f[k]));return p});const r=await run(['--review-snapshot',...paths],{},async()=>assert.fail('network'));assert.equal(r.mode,'redacted-health');assert.equal(r.ready,false)}finally{rmSync(dir,{recursive:true,force:true})}});
