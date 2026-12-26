export function reminderCandidates(items, now=Date.now()) {
 if(!Array.isArray(items)||!Number.isSafeInteger(now))throw new Error('Invalid reminder input');
 const hours=3600000;
 return items.flatMap(item=>{
  if(!item||typeof item.id!=='string'||!Number.isSafeInteger(item.updatedAt)||item.updatedAt>now||['completed','production deployed'].includes(item.status))return [];
  const interval=item.status==='failed'?0:item.critical===true?6*hours:item.status==='building'||item.status==='testing'?48*hours:24*hours;
  const dueAt=item.updatedAt+interval;
  if(now<dueAt)return [];
  const period=interval||24*hours;
  const key=item.id+':'+item.status+':'+item.updatedAt+':'+Math.floor((now-dueAt)/period);
  return [{itemId:item.id,key,dueAt,reason:item.status==='failed'?'failure':item.critical===true?'critical':interval===48*hours?'stalled':'outstanding'}];
 });
}
