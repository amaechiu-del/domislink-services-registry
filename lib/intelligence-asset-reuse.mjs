export async function reuseValidatedAsset(db,bucket,identity,hash){
 if(!identity?.scopes?.includes('intelligence:read')||typeof identity.tenantId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(identity.tenantId)||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))throw new Error('Invalid asset lookup');
 const rows=await db.prepare("SELECT asset_id AS assetId,content_type AS contentType,size_bytes AS size FROM intelligence_asset WHERE tenant_id=? AND sha256=? AND status='validated' AND license_approved=1 ORDER BY created_at DESC LIMIT 10").bind(identity.tenantId,hash).all();
 for(const row of rows.results??[]){
  if(typeof row.assetId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(row.assetId))continue;
  const object=await bucket.get('intelligence/'+identity.tenantId+'/'+row.assetId);
  if(!object||object.size!==row.size||row.size<1||row.size>20971520)continue;
  const bytes=await object.arrayBuffer();
  if(bytes.byteLength!==row.size)continue;
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual===hash)return {assetId:row.assetId,contentType:row.contentType,bytes};
 }
 return null;
}
