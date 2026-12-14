import { and,eq } from 'drizzle-orm';
import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaces,invoiceShares } from '../../../db/schema';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
import { workspaceSchema } from '../../../lib/workspace';
import {salesShareKey} from '../../../lib/sales-share';
import {env} from 'cloudflare:workers';
import {expandStoredWorkspace} from '../../../lib/workspace-storage';
import {recordSalesDeliveryEvent} from '../../../lib/sales-delivery-events';
import { tokenHash } from '../../../lib/share-token';
export const dynamic='force-dynamic';
async function action(request:Request,revoke:boolean){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const a=await resolveWorkspace(request,u);if(!['owner','editor'].includes(a.role)||a.demo)return Response.json({error:'Sharing is available for your real business workspace.'},{status:403});
 const {invoiceId,kind,purpose}=z.object({purpose:z.enum(['share','payment','reminder']).default('share'),invoiceId:z.string().min(1).max(100),kind:z.enum(['invoice','quote','receipt']).default('invoice')}).parse(await readBoundedJson(request,2000));const db=getDb();
 if(revoke){await db.update(invoiceShares).set({revoked:1}).where(and(eq(invoiceShares.workspaceId,a.key),eq(invoiceShares.invoiceId,salesShareKey(kind,invoiceId))));return Response.json({ok:true});}
 const [row]=await db.select().from(workspaces).where(eq(workspaces.userId,a.key)).limit(1);const data=row&&workspaceSchema.parse(expandStoredWorkspace(JSON.parse(row.data)));
 const invoice=data&&(kind==='quote'?data.quotes:data.invoices).find(i=>i.id===invoiceId);
 if(!invoice||invoice.status==='draft'||invoice.details?.voided||(kind==='receipt'&&invoice.status!=='paid'))return Response.json({error:'Save and issue this document before sharing it.'},{status:400});
 if(!z.string().email().safeParse(invoice.customerSnapshot?.email).success)return Response.json({error:'A customer email is required for a restricted sharing link.'},{status:400});
 const token=crypto.randomUUID()+crypto.randomUUID(),expiresAt=new Date(Date.now()+7*86400000).toISOString();
 await db.insert(invoiceShares).values({id:crypto.randomUUID(),workspaceId:a.key,invoiceId:salesShareKey(kind,invoiceId),tokenHash:await tokenHash(token),expiresAt,data:JSON.stringify(invoice),revoked:0});
  const url=new URL('/invoice/'+token,request.url);
 if(purpose!=='share'&&kind==='invoice')url.searchParams.set('payment','1');
 if(purpose==='reminder'&&kind==='invoice')await recordSalesDeliveryEvent(a.key,invoiceId,'reminder_prepared');
 return Response.json({url:url.href,expiresAt});
 }catch{return Response.json({error:'Unable to create the invoice link.'},{status:400});}
}
export async function GET(request:Request) {
 const user=await getChatGPTUser();
 if(!user)return Response.json({error:'Sign in required.'},{status:401});
 const id=z.string().min(1).max(100).safeParse(new URL(request.url).searchParams.get('invoiceId'));
 if(!id.success)return Response.json({error:'Choose an invoice.'},{status:400});
 try{
  const access=await resolveWorkspace(request,user);
  if(access.demo||!['owner','editor','viewer'].includes(access.role)||!env.DB)return Response.json({events:[]});
  const events=await env.DB.prepare('SELECT kind,occurred_at AS at FROM invoice_delivery_events WHERE workspace_id=? AND invoice_id=? ORDER BY occurred_at')
   .bind(access.key,id.data).all();
  return Response.json({events:events.results},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Tracking is unavailable.'},{status:403})}
}
export const POST=(r:Request)=>action(r,false);
export const DELETE=(r:Request)=>action(r,true);
