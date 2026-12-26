import {reminderCandidates} from './construction-reminders.mjs';
export async function enqueueConstructionReminders(db, items, now=Date.now()) {
 if(!db||typeof db.prepare!=='function')throw new TypeError('Existing D1 binding required');
 const candidates=reminderCandidates(items,now);
 let inserted=0;
 for(const c of candidates){
  const result=await db.prepare("INSERT INTO construction_reminder (reminder_key,item_id,reason,due_at,created_at) VALUES (?,?,?,?,?) ON CONFLICT(reminder_key) DO NOTHING").bind(c.key,c.itemId,c.reason,c.dueAt,now).run();
  if(result.success===false)throw new Error('Reminder persistence failed');
  inserted+=Number(result.meta?.changes===1);
 }
 return {candidates:candidates.length,inserted};
}
