import {env} from 'cloudflare:workers';

export async function recordSalesDeliveryEvent(workspace:string,invoice:string,kind:'viewed'|'reminder_prepared'){
 if(!env.DB)return;
 const conflict=kind==='viewed'?'DO NOTHING':'DO UPDATE SET occurred_at=excluded.occurred_at';
 await env.DB.prepare(`INSERT INTO invoice_delivery_events(workspace_id,invoice_id,kind,occurred_at)
  VALUES(?,?,?,?) ON CONFLICT(workspace_id,invoice_id,kind) ${conflict}`)
  .bind(workspace,invoice,kind,new Date().toISOString()).run();
}
