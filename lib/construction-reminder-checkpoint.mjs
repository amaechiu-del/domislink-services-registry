import {scanConstructionReminders} from './construction-reminder-scan.mjs';
// Resumable central scan. Duplicate scans are safe; revision CAS prevents a stale
// concurrent invocation from overwriting a newer cursor.
export async function advanceConstructionReminderScan({db,limit=100,now=Date.now()}){
 if(!db||typeof db.prepare!=='function')throw new Error('Existing D1 binding required');
 const checkpoint=await db.prepare("SELECT cursor,revision FROM construction_reminder_scan_checkpoint WHERE id='central'").first();
 if(!checkpoint||!Number.isSafeInteger(checkpoint.revision)||checkpoint.revision<0||(checkpoint.cursor!==null&&typeof checkpoint.cursor!=='string'))throw new Error('Reminder checkpoint unavailable');
 const result=await scanConstructionReminders({db,limit,now,after:checkpoint.cursor});
 const update=await db.prepare("UPDATE construction_reminder_scan_checkpoint SET cursor=?,revision=revision+1 WHERE id='central' AND revision=?").bind(result.nextCursor,checkpoint.revision).run();
 if(update.success===false)throw new Error('Reminder checkpoint unavailable');
 return {...result,checkpointAdvanced:update.meta?.changes===1};
}
