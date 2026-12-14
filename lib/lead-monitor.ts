import {env} from 'cloudflare:workers';
import {leadNotifierSchema,mergeLeadMatches} from './lead-notifier';
import {searchGroundedBuyerRequests} from './grounded-lead-search';
import {runBookingDelivery} from './booking-delivery';
import {runInboxSchedule} from './inbox/store';
import {MAX_STORED_WORKSPACE_BYTES} from './workspace-storage';

export async function monitorBuyerRequests(now=Date.now()) {
  if (!env.DB || !env.GEMINI_API_KEY) return;
  const db = env.DB;
  const at = new Date(now).toISOString();
  const due = new Date(now - 86_400_000).toISOString();
  const candidates = await db.prepare(`SELECT w.user_id AS id,json_extract(w.data,'$.leadNotifier') AS config
    FROM sima_workspaces w LEFT JOIN sima_hub_accounts a ON a.workspace_id=w.user_id
    LEFT JOIN lead_monitor_runs r ON r.workspace_id=w.user_id
    WHERE (a.state IS NULL OR a.state='active') AND w.user_id NOT LIKE '%:demo:%'
    AND json_extract(w.data,'$.leadNotifier.enabled')=1
    AND coalesce(json_extract(w.data,'$.leadNotifier.intentOnly'),1)=1
    AND length(trim(json_extract(w.data,'$.leadNotifier.keyword')))>=3
    AND coalesce(r.next_check_at,0)<=?
    AND coalesce(nullif(json_extract(w.data,'$.leadNotifier.lastAttempt'),''),json_extract(w.data,'$.leadNotifier.lastCheck'),'')<=?
    ORDER BY coalesce(r.next_check_at,0) LIMIT 4`).bind(now,due).all<{id:string;config:string}>();

  await Promise.allSettled(candidates.results.map(async ({id,config}) => {
    const lease = await db.prepare(`INSERT INTO lead_monitor_runs(workspace_id,next_check_at) VALUES(?,?)
      ON CONFLICT(workspace_id) DO UPDATE SET next_check_at=excluded.next_check_at
      WHERE lead_monitor_runs.next_check_at<=?`).bind(id,now+86_400_000,now).run();
    if (!lease.meta.changes) return;
    const parsed = leadNotifierSchema.safeParse(JSON.parse(config));
    if (!parsed.success) return;
    const settings = parsed.data;
    let next = {...settings,lastAttempt:at,lastError:''};
    try {
      const matches = await searchGroundedBuyerRequests(settings.keyword,settings.city,settings,new Date(now));
      const {newCount,...merged} = mergeLeadMatches(settings,matches,at);
      if (newCount) console.info('Lead monitor found qualifying requests.');
      next = merged;
    } catch {
      next.lastError = 'The last scheduled search could not reach the buyer-request source.';
    }
    // Compare only lead settings so an unrelated invoice or task edit during
    // the search is preserved. Keep the compact workspace media references.
    const updated = JSON.stringify(next);
    await db.prepare(`UPDATE sima_workspaces SET data=json_set(data,'$.leadNotifier',json(?)),
      revision=revision+1,updated_at=? WHERE user_id=? AND json_extract(data,'$.leadNotifier')=?
      AND length(CAST(json_set(data,'$.leadNotifier',json(?)) AS BLOB))<=?`)
      .bind(updated,at,id,config,updated,MAX_STORED_WORKSPACE_BYTES).run();
  }));
}

export async function runWorkspaceSchedule() {
  const retention=env.DB?.prepare("UPDATE intake_proposals SET source_text='' WHERE expires_at<=? AND source_text<>''").bind(Date.now()).run();
  const results = await Promise.allSettled([runBookingDelivery(),monitorBuyerRequests(),retention,runInboxSchedule()]);
  for (const [index,result] of results.entries()) {
    if (result.status === 'rejected') console.error(index===0?'Booking outbox run failed.':index===1?'Lead monitor run failed.':index===2?'Intake retention run failed.':'Inbox sync or retention failed.');
  }
}
