// Reminder keys originate from reminderCandidates: item ID, status, update time, period.
// Match exact prefix without LIKE wildcards; terminal or changed items are ineligible.
export const CURRENT_REMINDER_ITEM = "EXISTS (SELECT 1 FROM construction_item i WHERE i.id=construction_reminder.item_id AND i.status NOT IN ('completed','production deployed') AND substr(construction_reminder.reminder_key,1,length(i.id||':'||i.status||':'||i.updated_at||':'))=i.id||':'||i.status||':'||i.updated_at||':')";
