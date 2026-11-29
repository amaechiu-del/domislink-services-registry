import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verifyOwnership} from '../scripts/d1-signed-evidence.mjs';
import {run} from '../scripts/d1-inventory-cli.mjs';
const account='a'.repeat(32),uuid='00000000-0000-0000-0000-000000000001',snapshotDigest='b'.repeat(64),now=1000000;
function fixture(){const evidence={version:1,account,snapshotDigest,observedAt:now,claims:[{uuid,owner:'app'}]};const trust=[],signatures=[];for(const role of ['operator','reviewer']){const {publicKey,privateKey}=generateKeyPairSync('ed25519');trust.push({id:role,role,person:role,revoked:false,publicKey:publicKey.export({type:'spki',format:'pem'})});signatures.push({id:role,signature:sign(null,Buffer.from(JSON.stringify(evidence)),privateKey).toString('base64')});}return {evidence,trust,signatures,account,snapshotDigest,now};}
test('dual signatures verify but never authorize',()=>{const r=verifyOwnership(fixture());assert.equal(r.status,'dual-signature-verified');assert.equal(r.executionAuthorized,false);assert.equal(r.providerVerified,false)});
for(const [name,mutate] of Object.entries({tamper:p=>p.evidence.claims[0].owner='other',revoked:p=>p.trust[1].revoked=true,samePerson:p=>p.trust[1].person='operator',stale:p=>p.now+=900001,foreign:p=>p.account='c'.repeat(32),digest:p=>p.snapshotDigest='c'.repeat(64),missing:p=>p.signatures.pop()}))test(name+' rejects',()=>{const p=fixture();mutate(p);assert.throws(()=>verifyOwnership(p))});
test('account CLI integrates simulated provider endpoints',async()=>{const dir=mkdtempSync(join(tmpdir(),'d1-cli-'));try{const path=join(dir,'selection.json');writeFileSync(path,JSON.stringify({account,mode:'read-only',forecast:{limit:10,planned:2,monthlyGrowth:0}}));let calls=0;const r=await run(['--account-scan',path],{CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:'fixture-secret'},async(u,o)=>{calls++;assert.equal(o.method,'GET');assert.equal(o.redirect,'error');assert.ok(u.startsWith('https://api.cloudflare.com/'));return Response.json({success:true,result:u.includes('/d1/database')?[{uuid,name:'db'}]:[],result_info:{page:1,total_pages:1}})});assert.equal(calls,3);assert.equal(r.executionAuthorized,false);assert.equal(r.snapshot.databases.length,1);assert.equal(r.quotaForecast.projected,3);assert.ok(!JSON.stringify(r).includes('fixture-secret'));}finally{rmSync(dir,{recursive:true,force:true})}});
