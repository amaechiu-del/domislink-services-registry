import {inspectAssetSignature} from './intelligence-asset-inspection.mjs';
import {prepareAssetMetadata} from './intelligence-asset-metadata.mjs';
export async function ingestAsset(db,bucket,identity,input,now=Date.now()){
 const assetId=crypto.randomUUID();
 const bytes=input.bytes instanceof Uint8Array?new Uint8Array(input.bytes):input.bytes;
 const m=await prepareAssetMetadata(identity,{...input,bytes,assetId},now);
 if(!inspectAssetSignature(bytes,m.contentType))throw new Error('Asset signature mismatch');
 const key='intelligence/'+m.tenantId+'/'+assetId;
 await bucket.put(key,bytes,{httpMetadata:{contentType:m.contentType},customMetadata:{status:'draft'}});
 // Do not delete on ambiguous database failure: reconcile orphaned objects separately.
 const result=await db.prepare("INSERT INTO intelligence_asset (asset_id,tenant_id,created_by,sha256,content_type,size_bytes,provenance,license,license_approved,status,created_at) VALUES (?,?,?,?,?,?,?,?,0,'draft',?)").bind(assetId,m.tenantId,m.createdBy,m.hash,m.contentType,m.size,m.provenance,m.license,m.createdAt).run();
 if(result.meta?.changes!==1)throw new Error('Asset catalog persistence unverified');
 return {assetId,status:'draft',hash:m.hash};
}
