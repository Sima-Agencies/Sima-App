import { and,eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { invoiceShares,workspaces,workspaceAccess } from '../../../db/schema';
import { InvoicePaper } from '../../../components/invoice-studio';
import { tokenHash } from '../../../lib/share-token';
import { workspaceSchema } from '../../../lib/workspace';
import { requireChatGPTUser } from '../../chatgpt-auth';
export const dynamic='force-dynamic';
export default async function SharedInvoice({params}:{params:Promise<{token:string}>}){
 const {token}=await params;const user=await requireChatGPTUser('/invoice/'+encodeURIComponent(token));
 const unavailable=<main className="paper"><h1>Invoice unavailable</h1><p>Sign in using the customer email on the invoice, or request a new copy from the sender.</p></main>;
 if(!/^[a-f0-9-]{72}$/.test(token))return unavailable;
 const db=getDb(),[row]=await db.select().from(invoiceShares).where(eq(invoiceShares.tokenHash,await tokenHash(token))).limit(1);
 if(!row||row.revoked||row.expiresAt<new Date().toISOString())return unavailable;
 const snapshot=JSON.parse(row.data);
 if(user.emailVerified===false&&user.userId!==row.workspaceId)return unavailable;
 const [grant]=await db.select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,row.workspaceId),eq(workspaceAccess.email,user.email.toLowerCase()))).limit(1);
 if(user.userId!==row.workspaceId&&user.email.toLowerCase()!==snapshot.customerSnapshot?.email?.toLowerCase()&&(!grant||!['editor','viewer'].includes(grant.role)))return unavailable;
 const [workspace]=await db.select().from(workspaces).where(eq(workspaces.userId,row.workspaceId)).limit(1);
 const current=workspace&&workspaceSchema.parse(JSON.parse(workspace.data)).invoices.find(i=>i.id===row.invoiceId);
 if(!current||current.details?.voided)return unavailable;
 return <main style={{padding:'30px',background:'#f5f3f7',minHeight:'100vh'}}><p style={{textAlign:'center'}}>Restricted invoice · use your browser’s print option to save a PDF.</p><InvoicePaper invoice={current}/></main>;
}
