import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,statSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {exportPrivate} from '../scripts/d1-private-export.mjs';
import {snapshot} from '../scripts/d1-history.mjs';
import {readiness,redact} from '../scripts/d1-readiness.mjs';
test('private export exclusive files and repository guard',()=>{const d=mkdtempSync(join(tmpdir(),'export-'));try{const root=join(d,'repo'),out=join(d,'private');mkdirSync(root);mkdirSync(out,{mode:0o700});const report={executionAuthorized:false,accountCoverageComplete:false};assert.throws(()=>exportPrivate(report,root,root));const a=exportPrivate(report,out,root),b=exportPrivate(report,out,root);assert.notEqual(a,b);assert.deepEqual(JSON.parse(readFileSync(a)),report);if(process.platform!=='win32')assert.equal(statSync(a).mode&0o777,0o600)}finally{rmSync(d,{recursive:true,force:true})}});
test('stale and future snapshots fail',()=>{for(const time of [1, epoch()+1]){const s=snapshot({account:'a'.repeat(32),observedAt:time,databases:[],bindings:[]});assert.throws(()=>readiness({snapshot:s},null,[],epoch()))}});function epoch(){return 1000000}
test('unsigned report counts excluded',()=>{const s=snapshot({account:'a'.repeat(32),observedAt:epoch(),databases:[],bindings:[]});const scan={snapshot:s,drift:['fake'],unreferenced:['fake']};const r=redact(scan,readiness(scan,null,[],epoch()));assert.equal(r.driftCount,undefined);assert.equal(r.reportIntegrity,'snapshot-only')});
