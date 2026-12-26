const verified = new Set(['verified','preview deployed','production deployed','completed']);
export function constructionReport(items) {
 if (!Array.isArray(items)) throw new TypeError('Inventory required');
 const ids=new Set(), built=[], outstanding=[], blocked=[];
 for(const item of items){
  if(!item || typeof item.id!=='string' || !item.id || ids.has(item.id)) throw new Error('Invalid or duplicate item');
  ids.add(item.id);
  const evidenced=Array.isArray(item.evidence)&&item.evidence.some(e=>typeof e==='string'&&e.trim());
  if(verified.has(item.status)&&evidenced) built.push(item.id);
  else outstanding.push(item.id);
  if(['blocked','failed'].includes(item.status)) blocked.push(item.id);
 }
 return {total:ids.size,built,outstanding,blocked};
}
