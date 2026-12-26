import {enqueueConstructionReminders} from './construction-reminder-queue.mjs';

// A bounded, resumable scan of the existing tracker; no network or delivery side effects.
export async function scanConstructionReminders({db,after=null,limit=100,now=Date.now()}){
 if(!db||typeof db.prepare!=='function'||(after!==null&&(typeof after!=='string'||!after||after.length>256))||!Number.isSafeInteger(limit)||limit<1||limit>500||!Number.isSafeInteger(now))throw new Error('Invalid reminder scan configuration');
 const result=await db.prepare("SELECT id,status,updated_at AS updatedAt FROM construction_item WHERE status NOT IN ('completed','production deployed') AND updated_at<=? AND (? IS NULL OR id>?) ORDER BY id LIMIT ?").bind(now,after,after,limit+1).all();
 if(result.success===false||!Array.isArray(result.results)||result.results.length>limit+1)throw new Error('Reminder scan unavailable');
 const rows=result.results.slice(0,limit);
 let previous=after;
 for(const row of rows){
  if(typeof row?.id!=='string'||!row.id||row.id.length>256||!Number.isSafeInteger(row.updatedAt)||typeof row.status!=='string'||(previous!==null&&row.id===previous))throw new Error('Invalid tracker row');
  previous=row.id;
 }
 const partial=result.results.length>limit;
 const queued=await enqueueConstructionReminders(db,rows,now);
 return {scanned:rows.length,...queued,partial,nextCursor:partial?rows.at(-1).id:null};
}
