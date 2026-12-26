import test from 'node:test';
import assert from 'node:assert/strict';
import {constructionEvidenceLink as link} from '../lib/construction-evidence-links.mjs';
test('only exact approved repository and evidence type allowed',()=>{
 const repos=['owner/repo'],url='https://github.com/owner/repo/actions/runs/123';
 assert.equal(link('test',url,repos).url,url);
 for(const bad of [url+'?x=1',url.replace('owner/repo','other/repo'),url.replace('github.com','github.com.evil.test'),'javascript:alert(1)'])assert.equal(link('test',bad,repos),null);
 assert.equal(link('commit',url,repos),null);
});
