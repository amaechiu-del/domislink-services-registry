import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function snapshot({account,observedAt,databases,bindings,source}){
 if(!/^[a-f0-9]{32}$/.test(account)||!Number.isFinite(observedAt)||!Array.isArray(databases)||!Array.isArray(bindings))throw Error('Invalid snapshot');
 const clean={account,observedAt,source:source==='cloudflare-api'?'asserted-cloudflare-api':'operator',databases:databases.map(d=>({uuid:String(d.uuid),name:String(d.name)})).sort((a,b)=>a.uuid.localeCompare(b.uuid)),bindings:bindings.map(b=>({worker:String(b.worker??b.name),environment:String(b.environment??'unknown'),binding:String(b.binding),uuid:String(b.uuid)})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))};
 return {...clean,digest:hash(clean),authenticated:false};
}
function verify(s){const {digest,authenticated,...body}=s;if(authenticated!==false||hash(body)!==digest)throw Error('Snapshot integrity mismatch');}
export function compareHistory(previous,current){
 verify(previous);verify(current);
 if(previous.account!==current.account||current.observedAt<=previous.observedAt)throw Error('Invalid history sequence');
 const changes=(a,b)=>{const old=new Set(a.map(x=>JSON.stringify(x))),next=new Set(b.map(x=>JSON.stringify(x)));return {added:b.filter(x=>!old.has(JSON.stringify(x))),removed:a.filter(x=>!next.has(JSON.stringify(x)))};};
 const databases=changes(previous.databases,current.databases),bindings=changes(previous.bindings,current.bindings);
 return {mode:'advisory',executionAuthorized:false,databases,bindings,alert:!!(databases.added.length+databases.removed.length+bindings.added.length+bindings.removed.length),provenance:'content-digest-only'};
}
export function forecast({count,limit,planned,monthlyGrowth}){
 if(![count,limit,planned,monthlyGrowth].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid forecast');
 const projected=count+planned+monthlyGrowth;
 return {projected,remaining:limit-projected,alert:projected>=limit,executionAuthorized:false,assumption:'operator-supplied quota and growth; not provider verification'};
}
