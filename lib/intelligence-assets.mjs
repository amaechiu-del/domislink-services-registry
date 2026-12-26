const types=new Set(['image/png','image/jpeg','image/webp','audio/mpeg','audio/wav','video/mp4','application/pdf']);
function prefix(identity,scope){
 if(!identity?.scopes?.includes(scope)||typeof identity.tenantId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(identity.tenantId))throw new Error('Asset access denied');
 return 'intelligence/'+identity.tenantId+'/';
}
export async function storeAsset(bucket,identity,{bytes,contentType}){
 const base=prefix(identity,'intelligence:write');
 if(!(bytes instanceof Uint8Array)||bytes.byteLength===0||bytes.byteLength>20*1024*1024||!types.has(contentType))throw new Error('Invalid asset');
 const id=crypto.randomUUID();
 await bucket.put(base+id,bytes,{httpMetadata:{contentType},customMetadata:{status:'draft'}});
 return {id,contentType,size:bytes.byteLength,status:'draft'};
}
export async function readAsset(bucket,identity,id){
 const base=prefix(identity,'intelligence:read');
 if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id))throw new Error('Invalid asset ID');
 return bucket.get(base+id);
}
