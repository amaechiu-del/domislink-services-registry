// Offline assessment only. No provider API or mutation operations.
export function assessD1(input, now=Date.now()) {
 const {databases,bindings,quota,observedAt,complete,requested=2}=input;
 if(!Array.isArray(databases)||!Array.isArray(bindings)||!Number.isInteger(requested)||requested<0) throw Error('Invalid inventory');
 const ids=new Map(),names=new Set(),issues=[];
 for(const d of databases){
 if(!d||typeof d.name!=='string'||!d.name.trim()||!(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(d.uuid))) throw Error('Invalid database');
 const id=d.uuid.toLowerCase();
 if(ids.has(id)||names.has(d.name.toLowerCase())) issues.push('duplicate inventory identity');
 ids.set(id,{...d,owners:new Set()});names.add(d.name.toLowerCase());
 }
 for(const b of bindings){
 if(!b||typeof b.uuid!=='string'||typeof b.owner!=='string'||!b.owner.trim())throw Error('Invalid binding');
 const d=ids.get(b.uuid.toLowerCase());
 if(!d){issues.push('unknown binding target');continue;}
 d.owners.add(b.owner);
 }
 const inventory=[...ids.values()].map(d=>({name:d.name,uuid:d.uuid,owners:[...d.owners].sort(),classification:d.classification??'unknown',environment:d.environment??'unknown'}));
 for(const d of inventory)if(d.owners.length!==1)issues.push('ownership review: '+d.name);
 const fresh=complete===true&&Number.isFinite(observedAt)&&observedAt<=now&&now-observedAt<=900000;
 const quotaKnown=quota?.plan==='free'&&quota?.verified===true&&Number.isInteger(quota.databaseLimit)&&quota.databaseLimit>=0&&quota.storageHeadroomVerified===true&&quota.operationHeadroomVerified===true;
 const remaining=quotaKnown?quota.databaseLimit-databases.length:null;
 const candidates=[];
 for(let i=0;i<inventory.length;i++)for(let j=i+1;j<inventory.length;j++){
 const a=inventory[i],b=inventory[j];
 if(a.owners.length===1&&b.owners.length===1&&a.owners[0]===b.owners[0]&&a.classification==='non-sensitive'&&b.classification==='non-sensitive'&&a.environment==='staging'&&b.environment==='staging'&&!/identity|sso|auth|pay|token|church|member/i.test(a.name+' '+b.name))candidates.push({databases:[a.uuid,b.uuid],status:'review-only',requirements:['dependency audit','namespace and migration ledger review','backup and restore rehearsal','separate approval']});
 }
 return {mode:'plan-only',executionAuthorized:false,quotaEvidence:'operator-asserted',inventory,issues,candidates,remaining,capacityReview:fresh&&quotaKnown&&issues.length===0&&remaining>=requested?'eligible-for-independent-review':'blocked'};
}
