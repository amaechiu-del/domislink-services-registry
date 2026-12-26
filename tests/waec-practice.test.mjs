import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {originalMathPractice,generateAccountedWaecPractice as generate} from '../lib/waec-practice.mjs';
const query={level:'SS1',topic:'linear-equations',count:4};
const fixture=()=>{
 const sql=new DatabaseSync(':memory:');
 for(const name of ['intelligence-bank','ai-usage-accounting','provider-quota'])sql.exec(readFileSync(new URL('../docs/proposed-schema/'+name+'.sql',import.meta.url),'utf8'));
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {all:async()=>({results:stmt.all(...args)}),run:async()=>({meta:{changes:Number(stmt.run(...args).changes)}})}}}}};
 return {sql,db};
};
test('original math exercises have distinct options and independently computed answers',()=>{
 for(const topic of ['linear-equations','percentages','ratio']){
  const rows=originalMathPractice({...query,topic,count:20});
  rows.forEach((q,i)=>{const n=i+3,f=i%5+2;const expected=topic==='linear-equations'?n:topic==='ratio'?n*f:5*(i%8+2)*20*(i+5)/100;
   assert.equal(Number(q.options[q.correctAnswerIndex]),expected);assert.equal(new Set(q.options).size,4);assert.equal(q.officialExamMaterial,false);});
  assert.equal(new Set(rows.map(q=>q.question)).size,20);
 }
 assert.throws(()=>originalMathPractice({...query,topic:'unsupported'}));
});
test('accounted fallback does not call providers and duplicate IDs cannot repeat',async()=>{
 const {sql,db}=fixture();
 try{
  const opts={db,operationId:'practice-1',query,now:()=>100};
  const r=await generate(opts);assert.equal(r.source,'deterministic-rules');assert.equal(r.curriculumAlignment,'unverified');assert.equal(r.questions.length,4);
  assert.equal((await generate(opts)).status,'duplicate');
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM ai_usage_attempt').get().n,2);
 }finally{sql.close();}
});
test('only valid shared original bank content can precede deterministic rules',async()=>{
 const {sql,db}=fixture();
 try{
  const key='waec-practice:math:ss1:linear-equations',value=originalMathPractice(query);
  const insert=sql.prepare("INSERT INTO intelligence_bank(id,created_by,bank,lookup_key,version,language,tenant_id,visibility,status,license_approved,provenance,review_until,value_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)");
  insert.run('shared','reviewer','questions',key,'v1','en',null,'shared','validated',1,'fixture',200,JSON.stringify(value));
  insert.run('private','reviewer','questions',key,'v1','en','other','tenant','validated',1,'fixture',200,JSON.stringify(value));
  const r=await generate({db,operationId:'practice-2',query,now:()=>100});assert.equal(r.source,'validated-banks');
  sql.prepare("UPDATE intelligence_bank SET value_json=? WHERE id='shared'").run(JSON.stringify(value.map(q=>({...q,officialExamMaterial:true}))));
  assert.equal((await generate({db,operationId:'practice-3',query,now:()=>100})).source,'deterministic-rules');
 }finally{sql.close();}
});
