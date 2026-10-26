import { and,eq } from 'drizzle-orm';
import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaces,invoiceShares } from '../../../db/schema';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
import { workspaceSchema } from '../../../lib/workspace';
import { tokenHash } from '../../../lib/share-token';
export const dynamic='force-dynamic';
async function action(request:Request,revoke:boolean){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const a=await resolveWorkspace(request,u);if(!['owner','editor'].includes(a.role)||a.demo)return Response.json({error:'Sharing is available for your real business workspace.'},{status:403});
 const {invoiceId}=z.object({invoiceId:z.string().max(100)}).parse(await readBoundedJson(request,2000));const db=getDb();
 if(revoke){await db.update(invoiceShares).set({revoked:1}).where(and(eq(invoiceShares.workspaceId,a.key),eq(invoiceShares.invoiceId,invoiceId)));return Response.json({ok:true});}
 const [row]=await db.select().from(workspaces).where(eq(workspaces.userId,a.key)).limit(1);const invoice=row&&workspaceSchema.parse(JSON.parse(row.data)).invoices.find(i=>i.id===invoiceId);
 if(!invoice||invoice.status==='draft'||invoice.details?.voided)return Response.json({error:'Save and issue a valid invoice first.'},{status:400});
 if(!z.string().email().safeParse(invoice.customerSnapshot?.email).success)return Response.json({error:'A customer email is required for a restricted sharing link.'},{status:400});
 const token=crypto.randomUUID()+crypto.randomUUID(),expiresAt=new Date(Date.now()+7*86400000).toISOString();
 await db.insert(invoiceShares).values({id:crypto.randomUUID(),workspaceId:a.key,invoiceId,tokenHash:await tokenHash(token),expiresAt,data:JSON.stringify(invoice),revoked:0});
 return Response.json({url:new URL('/invoice/'+token,request.url).href,expiresAt});
 }catch{return Response.json({error:'Unable to create the invoice link.'},{status:400});}
}
export const POST=(r:Request)=>action(r,false);
export const DELETE=(r:Request)=>action(r,true);
