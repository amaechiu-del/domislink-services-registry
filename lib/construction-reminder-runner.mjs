import {CURRENT_REMINDER_ITEM} from './construction-reminder-current.mjs';
import {dispatchReminder} from './construction-reminder-dispatch.mjs';
export async function runReminderQueue({db,deliver,limit=25,now=Date.now}) {
 if(!Number.isSafeInteger(limit)||limit<1||limit>100||typeof deliver!=='function')throw new Error('Invalid runner configuration');
 const time=now();
 const result=await db.prepare("SELECT reminder_key AS reminderKey FROM construction_reminder WHERE due_at<=? AND attempts<5 AND (status='pending' OR (status='sending' AND lease_until<=?)) AND "+CURRENT_REMINDER_ITEM+" ORDER BY due_at,reminder_key LIMIT ?").bind(time,time,limit).all();
 if(result.success===false||!Array.isArray(result.results)||result.results.length>limit)throw new Error("Reminder queue unavailable");
 const outcomes=[];
 for(const row of result.results??[])outcomes.push({key:row.reminderKey,...await dispatchReminder(db,row.reminderKey,deliver,now)});
 return outcomes;
}
