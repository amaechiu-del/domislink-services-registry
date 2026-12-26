import {CURRENT_REMINDER_ITEM} from './construction-reminder-current.mjs';
export async function dispatchReminder(db,key,deliver,now=Date.now) {
 if(typeof key!=='string'||!key||typeof deliver!=='function')throw new Error('Invalid dispatch');
 const time=now(),lease=time+120000;
 const claim=await db.prepare("UPDATE construction_reminder SET status='sending',attempts=attempts+1,lease_until=? WHERE reminder_key=? AND due_at<=? AND attempts<5 AND (status='pending' OR (status='sending' AND lease_until<=?)) AND "+CURRENT_REMINDER_ITEM+" RETURNING reminder_key AS reminderKey,item_id AS itemId,reason,attempts").bind(lease,key,time,time).first();
 if(!claim)return {status:'not-claimed'};
 let delivered=false;
 try{delivered=(await deliver({idempotencyKey:key,itemId:claim.itemId,reason:claim.reason}))?.status==='success';}catch{}
 const result=await db.prepare("UPDATE construction_reminder SET status=?,sent_at=?,lease_until=NULL WHERE reminder_key=? AND status='sending' AND attempts=? AND lease_until=?").bind(delivered?'sent':claim.attempts>=5?'failed':'pending',delivered?now():null,key,claim.attempts,lease).run();
 return {status:result.meta?.changes===1?(delivered?'sent':'delivery-failed'):'lease-lost'};
}
