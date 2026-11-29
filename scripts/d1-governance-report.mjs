import {assessD1} from './d1-resource-governance.mjs';
export function report({inventory,manifest,quotaEvidence,bindings},now=Date.now()){
 if(!inventory||!Array.isArray(manifest?.applications)||!Array.isArray(bindings))throw Error('Missing report inputs');
 const fresh=Number.isFinite(quotaEvidence?.observedAt)&&quotaEvidence.observedAt<=now&&now-quotaEvidence.observedAt<=900000;
 const quotaValid=fresh&&quotaEvidence.account===inventory.account&&quotaEvidence.source==='operator-dashboard'&&typeof quotaEvidence.reference==='string'&&quotaEvidence.reference.trim().length>0;
 const expected=new Map();
 for(const app of manifest.applications){if(expected.has(app.database))throw Error('Duplicate expected database');expected.set(app.database,app);}
 const databases=inventory.databases.map(d=>({...d,classification:expected.get(d.name)?.classification??'unknown',environment:'unknown'}));
 const result=assessD1({databases,bindings,observedAt:inventory.observedAt,complete:inventory.complete,quota:quotaValid?quotaEvidence.quota:null},now);
 return {...result,capacityReview:'blocked',quotaEvidence:quotaValid?'operator-asserted-fresh':'missing-or-invalid',dependencies:manifest.applications.map(a=>({owner:a.owner,expectedDatabase:a.database,dependencies:a.dependencies,liveOwnershipVerified:false})),candidates:[],reason:'Independent binding, environment and quota verification required'};
}
