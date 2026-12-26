import {routeAccountedZeroCost} from './ai-usage-accounting.mjs';
import {retrieveIntelligence} from './intelligence-bank.mjs';
const topics=['linear-equations','percentages','ratio'];
const levels=['SS1','SS2','SS3'];
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const validText=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max;
export function validateOriginalPractice(q){
 if(!exact(q,['question','options','correctAnswerIndex','explanation','origin','officialExamMaterial'])||q.origin!=='original'||q.officialExamMaterial!==false||!validText(q.question,1000)||!validText(q.explanation,2000)||!Array.isArray(q.options)||q.options.length!==4||!q.options.every(x=>validText(x,200))||new Set(q.options.map(x=>x.trim().toLowerCase())).size!==4||!Number.isInteger(q.correctAnswerIndex)||q.correctAnswerIndex<0||q.correctAnswerIndex>3)throw Error('Invalid original practice');
 return q;
}
export function validatePracticeRequest(input){
 if(!exact(input,['level','topic','count'])||!levels.includes(input.level)||!topics.includes(input.topic)||!Number.isSafeInteger(input.count)||input.count<1||input.count>20)throw Error('Unsupported practice request');
 return input;
}
export function originalMathPractice(query){
 const {topic,count}=validatePracticeRequest(query);
 return Array.from({length:count},(_,i)=>{
  const n=i+3, factor=i%5+2;
  let question,answer,explanation;
  if(topic==='linear-equations'){
   const b=i+4,c=factor*n+b;answer=n;question='Solve for x: '+factor+'x + '+b+' = '+c+'.';explanation='Subtract '+b+' from both sides, then divide by '+factor+'. x = '+n+'.';
  }else if(topic==='percentages'){
   const p=5*(i%8+2),base=20*(i+5);answer=p*base/100;question='Find '+p+'% of '+base+'.';explanation=p+'/100 × '+base+' = '+answer+'.';
  }else{
   answer=n*factor;question='Two quantities are in the ratio 1:'+factor+'. If the smaller quantity is '+n+', find the larger quantity.';explanation='Multiply '+n+' by '+factor+' to obtain '+answer+'.';
  }
  const options=[answer,answer+1,answer+2,answer+3].map(String);for(let j=0;j<i%4;j++)options.push(options.shift());
  return validateOriginalPractice({question,options,correctAnswerIndex:options.indexOf(String(answer)),explanation,origin:'original',officialExamMaterial:false});
 });
}
async function bankPractice(db,query,now){
 const key='waec-practice:math:'+query.level.toLowerCase()+':'+query.topic;
 const r=await db.prepare("SELECT lookup_key,version,language,visibility,status,license_approved,provenance,review_until,value_json FROM intelligence_bank WHERE tenant_id IS NULL AND visibility='shared' AND bank='questions' AND lookup_key=? AND version='v1' AND language='en' LIMIT 1").bind(key).all();
 if(r.success===false||!Array.isArray(r.results))throw Error('Bank unavailable');
 const records=r.results.map(x=>({tenantId:null,bank:'questions',key:x.lookup_key,version:x.version,language:x.language,visibility:x.visibility,status:x.status,licenseApproved:x.license_approved===1,provenance:x.provenance,reviewUntil:x.review_until,value:JSON.parse(x.value_json)}));
 const value=retrieveIntelligence(records,{tenantId:'waec-shared-only',bank:'questions',key,version:'v1',language:'en'},now())[0]?.value;
 if(!Array.isArray(value)||value.length<query.count||value.length>100)return {status:'miss'};
 const questions=value.map(validateOriginalPractice);
 if(new Set(questions.map(q=>q.question.trim().toLowerCase())).size!==questions.length)return {status:'miss'};
 return {status:'success',value:questions.slice(0,query.count)};
}
// Trusted server-only integration; no student identifiers, prompts, or provider calls.
export async function generateAccountedWaecPractice({db,operationId,query,now=Date.now}){
 const request=validatePracticeRequest(query);
 const providers=[{id:'waec-question-bank',kind:'validated-banks',enabled:true,authorized:true,externalCostMicros:0},{id:'waec-math-rules',kind:'deterministic-rules',enabled:true,authorized:true,externalCostMicros:0}];
 const result=await routeAccountedZeroCost({db,appId:'waec-hub',operationId,providers,request,now,handlers:{'waec-question-bank':q=>bankPractice(db,q,now),'waec-math-rules':async q=>({status:'success',value:originalMathPractice(q)})}});
 if(result.status!=='success')return {status:result.status};
 return {status:'success',source:result.providerId==='waec-question-bank'?'validated-banks':'deterministic-rules',officialExamMaterial:false,curriculumAlignment:'unverified',authorizedExternalCostMicros:0,questions:result.value};
}
