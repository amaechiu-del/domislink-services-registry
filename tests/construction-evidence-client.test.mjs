import test from 'node:test';
import assert from 'node:assert/strict';
import {createEvidenceClient} from '../lib/construction-evidence-client.mjs';
test('evidence client sends token only in header and checks response identity',async()=>{
 const load=createEvidenceClient({getAccessToken:async()=>'secret',fetcher:async(url,opts)=>{
 assert.equal(url,'/v1/construction/evidence?app=a&item=b%26c');assert.equal(opts.headers.Authorization,'Bearer secret');assert.equal(opts.redirect,'error');
 return Response.json({appId:'a',itemId:'wrong',evidence:[]});
 }});
 await assert.rejects(load('a','b&c'),/Invalid evidence response/);
});
