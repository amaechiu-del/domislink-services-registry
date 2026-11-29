import {createPublicKey,verify,createHash} from 'node:crypto';
const digest=k=>createHash('sha256').update(k.export({type:'spki',format:'der'})).digest('hex');
export function verifyOwnership({evidence,signatures,trust,account,snapshotDigest,now=Date.now()}){
 if(!evidence||evidence.version!==1||evidence.account!==account||!(/^[a-f0-9]{64}$/.test(snapshotDigest))||evidence.snapshotDigest!==snapshotDigest||!Number.isSafeInteger(evidence.observedAt)||evidence.observedAt>now||now-evidence.observedAt>900000||!Array.isArray(evidence.claims)||!evidence.claims.length)throw Error('Invalid evidence context');
 const seen=new Set();
 for(const c of evidence.claims){if(!c||!(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(c.uuid))||typeof c.owner!=='string'||!c.owner.trim()||seen.has(c.uuid.toLowerCase()))throw Error('Invalid ownership claim');seen.add(c.uuid.toLowerCase());}
 if(!Array.isArray(signatures)||signatures.length!==2||!Array.isArray(trust))throw Error('Two trusted signatures required');
 const bytes=Buffer.from(JSON.stringify(evidence)),roles=new Set(),keys=new Set(),people=new Set();
 for(const s of signatures){
 const matches=trust.filter(t=>t.id===s.id);
 if(matches.length!==1)throw Error('Unknown signer');
 const t=matches[0];
 if(t.revoked!==false||!['operator','reviewer'].includes(t.role)||typeof t.person!=='string'||!t.person.trim()||roles.has(t.role)||people.has(t.person))throw Error('Independent active signers required');
 const key=createPublicKey(t.publicKey),fp=digest(key);
 if(key.asymmetricKeyType!=='ed25519'||keys.has(fp)||!verify(null,bytes,key,Buffer.from(s.signature,'base64')))throw Error('Invalid signature');
 roles.add(t.role);keys.add(fp);people.add(t.person);
 }
 return {status:'dual-signature-verified',claims:evidence.claims.map(c=>({uuid:c.uuid,owner:c.owner})),executionAuthorized:false,providerVerified:false,trustBasis:'locally supplied trust anchors; reviewer independence asserted by trust administrator'};
}
