import {advanceConstructionReminderScan} from './construction-reminder-checkpoint.mjs';
import {runReminderQueue} from './construction-reminder-runner.mjs';

// Candidate internal contract. The approved central service must resolve recipients,
// enforce its own authorization, and deduplicate the stable idempotency key.
export function createCentralReminderDelivery(binding){
 if(!binding||typeof binding.fetch!=='function')throw new Error('Approved reminder delivery binding required');
 return async reminder=>{
  const {idempotencyKey,itemId,reason}=reminder??{};
  if(typeof idempotencyKey!=='string'||!idempotencyKey||idempotencyKey.length>512||
     typeof itemId!=='string'||!itemId||itemId.length>256||
     !['failure','critical','stalled','outstanding'].includes(reason))throw new Error('Invalid reminder delivery request');
  const response=await binding.fetch('https://construction-reminder.internal/v1/deliver',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{'content-type':'application/json','idempotency-key':idempotencyKey},
   body:JSON.stringify({idempotencyKey,itemId,reason})
  });
  if(!response.ok)return {status:'failure'};
  const ack=await response.json();
  return {status:ack?.status==='success'&&ack.idempotencyKey===idempotencyKey?'success':'failure'};
 };
}

// No cron or external service is provisioned here. Trusted runtime flags default off.
export async function runScheduledConstructionReminders(env,{now=Date.now}={}){
 if(env?.CONSTRUCTION_REMINDER_SCAN_ENABLED!=='true')return {status:'disabled'};
 if(!env.DB||typeof env.DB.prepare!=='function')throw new Error('Existing reminder database required');
 const deliveryEnabled=env.CONSTRUCTION_REMINDER_DELIVERY_ENABLED==='true';
 const deliver=deliveryEnabled?createCentralReminderDelivery(env.CONSTRUCTION_REMINDER_DELIVERY):null;
 const scan=await advanceConstructionReminderScan({db:env.DB,limit:100,now:now()});
 if(!deliver)return {status:'scan-only',scan,delivery:{attempted:0}};
 if(!scan.checkpointAdvanced)return {status:'contended',scan,delivery:{attempted:0}};
 const outcomes=await runReminderQueue({db:env.DB,deliver,limit:10,now});
 const counts={attempted:outcomes.length};
 for(const {status} of outcomes)counts[status]=(counts[status]??0)+1;
 return {status:'processed',scan,delivery:counts};
}
