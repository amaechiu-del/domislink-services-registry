import test from 'node:test';
import assert from 'node:assert/strict';
import {constructionReport} from '../lib/construction-tracker.mjs';
test('require evidence and report blockers',()=>{
 const report=constructionReport([{id:'a',status:'verified',evidence:['test-run']},{id:'b',status:'completed',evidence:[]},{id:'c',status:'blocked'},{id:'d',status:'committed',evidence:['commit']}]);
 assert.deepEqual(report,{total:4,built:['a'],outstanding:['b','c','d'],blocked:['c']});
});
test('reject duplicate inventory identifiers',()=>assert.throws(()=>constructionReport([{id:'a'},{id:'a'}])));
