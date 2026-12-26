export async function inspectAssetOrphans(db,bucket,identity,{cursor,now=Date.now(),minAgeMs=86400000}={}){
 if(!identity?.scopes?.includes('intelligence:audit')||typeof identity.tenantId!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(identity.tenantId)||!Number.isSafeInteger(minAgeMs)||minAgeMs<86400000||!Number.isSafeInteger(now))throw new Error('Invalid asset audit');
 const prefix='intelligence/'+identity.tenantId+'/';
 const page=await bucket.list({prefix,limit:100,...(cursor?{cursor}:{})});
 const candidates=[];
 for(const object of page.objects??[]){
  if(typeof object.key!=='string'||!object.key.startsWith(prefix))continue;
  const id=object.key.slice(prefix.length),uploaded=Date.parse(object.uploaded);
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)||!Number.isFinite(uploaded)||now-uploaded<minAgeMs)continue;
  const row=await db.prepare('SELECT asset_id FROM intelligence_asset WHERE tenant_id=? AND asset_id=?').bind(identity.tenantId,id).first();
  if(!row)candidates.push({assetId:id,uploadedAt:uploaded,status:'catalog-record-not-observed'});
 }
 return {candidates,partial:page.truncated===true,cursor:page.truncated?page.cursor:undefined};
}
