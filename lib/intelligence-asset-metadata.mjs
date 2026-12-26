export async function prepareAssetMetadata(identity,{assetId,bytes,contentType,provenance,license},now=Date.now()){
 if(!identity?.scopes?.includes('intelligence:write')||typeof identity.tenantId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(identity.tenantId)||typeof identity.subject!=='string'||!identity.subject)throw new Error('Asset access denied');
 if(typeof assetId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(assetId)||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>20*1024*1024||!['image/png','image/jpeg','image/webp','audio/mpeg','audio/wav','video/mp4','application/pdf'].includes(contentType))throw new Error('Invalid asset');
 if(typeof provenance!=='string'||!provenance.trim()||provenance.length>2048||typeof license!=='string'||!license.trim()||license.length>512)throw new Error('Provenance and license required');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 return {assetId,tenantId:identity.tenantId,createdBy:identity.subject,hash,contentType,size:bytes.length,provenance:provenance.trim(),license:license.trim(),status:'draft',licenseApproved:false,createdAt:now};
}
export async function findAssetDuplicates(db,identity,hash){
 if(!identity?.scopes?.includes('intelligence:read')||typeof identity.tenantId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(identity.tenantId)||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))throw new Error('Invalid duplicate lookup');
 const r=await db.prepare("SELECT asset_id AS assetId,status FROM intelligence_asset WHERE tenant_id=? AND sha256=? LIMIT 50").bind(identity.tenantId,hash).all();
 return r.results??[];
}
