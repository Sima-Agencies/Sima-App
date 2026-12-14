import {waitUntil} from 'cloudflare:workers';
import {invoicePayment} from '../../../lib/sales-payment';
import {recordSalesDeliveryEvent} from '../../../lib/sales-delivery-events';
import {formatMoney} from '../../../lib/format';
import {expandStoredWorkspace} from '../../../lib/workspace-storage';
import { and,eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { invoiceShares,workspaces,workspaceAccess } from '../../../db/schema';
import { AcceptSharedQuote } from '../../../components/accept-shared-quote';
import { InvoicePaper } from '../../../components/invoice-studio';
import {parseSalesShareKey} from '../../../lib/sales-share';
import {quoteAsInvoice} from '../../../lib/sales-document';
import { tokenHash } from '../../../lib/share-token';
import { quoteSchema,workspaceSchema } from '../../../lib/workspace';
import { requireChatGPTUser } from '../../chatgpt-auth';
export const dynamic='force-dynamic';
export default async function SharedInvoice({params,searchParams}:{params:Promise<{token:string}>;searchParams:Promise<{payment?:string}>}){
 const {token}=await params;const user=await requireChatGPTUser('/invoice/'+encodeURIComponent(token)+((await searchParams).payment==='1'?'?payment=1':''));
 const unavailable=<main className="paper"><h1>Document unavailable</h1><p>Sign in using the customer email on the document, or request a new copy from the sender.</p></main>;
 if(!/^[a-f0-9-]{72}$/.test(token))return unavailable;
 const db=getDb(),[row]=await db.select().from(invoiceShares).where(eq(invoiceShares.tokenHash,await tokenHash(token))).limit(1);
 if(!row||/^(project|claim):/.test(row.invoiceId)||row.revoked||row.expiresAt<new Date().toISOString())return unavailable;
 const snapshot=JSON.parse(row.data);
 if(user.emailVerified===false&&user.userId!==row.workspaceId)return unavailable;
 const [grant]=await db.select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,row.workspaceId),eq(workspaceAccess.email,user.email.toLowerCase()))).limit(1);
 if(user.userId!==row.workspaceId&&user.email.toLowerCase()!==snapshot.customerSnapshot?.email?.toLowerCase()&&(!grant||!['editor','viewer'].includes(grant.role)))return unavailable;
 const [workspace]=await db.select().from(workspaces).where(eq(workspaces.userId,row.workspaceId)).limit(1);
 const data=workspace&&workspaceSchema.parse(expandStoredWorkspace(JSON.parse(workspace.data)));
 const {id,kind}=parseSalesShareKey(row.invoiceId);
 const savedQuote=kind==='quote'?quoteSchema.safeParse(snapshot):undefined;
 const quote=data?.quotes.some(q=>q.id===id&&q.status!=='draft')&&savedQuote?.success?savedQuote.data:undefined;
 const current=quote?quoteAsInvoice(quote):kind==='quote'?undefined:data?.invoices.find(i=>i.id===id);
 if(!current||current.status==='draft'||current.details?.voided||(kind==='receipt'&&current.status!=='paid'))return unavailable;
 const status=data?.quotes.find(item=>item.id===id)?.status;
 const canAccept=quote&&quote.documentType!=='proforma'&&status==='sent'&&user.emailVerified===true&&quote.customerSnapshot?.email.toLowerCase()===user.email.toLowerCase();
 const documentLabel=quote?(quote.documentType==='proforma'?'PRO FORMA INVOICE':'QUOTATION'):undefined;
 const paymentMode=(await searchParams).payment==='1';
 if(kind==='invoice'&&user.userId!==row.workspaceId&&user.email.toLowerCase()===snapshot.customerSnapshot?.email?.toLowerCase()){
  waitUntil(recordSalesDeliveryEvent(row.workspaceId,id,'viewed').catch(()=>console.warn('Invoice view could not be recorded.')));
 }
 if(kind==='invoice'&&paymentMode){
  const payment=await invoicePayment(row.workspaceId,current);
  return <main className="shared-sales-document"><section className="panel form-panel">
   <h1>Pay invoice {current.number}</h1>
   <p>{current.brand.business}</p>
   <dl><dt>Total</dt><dd>{formatMoney(payment.total)}</dd><dt>Balance due</dt><dd>{formatMoney(payment.due)}</dd><dt>Payment reference</dt><dd>{payment.reference}</dd></dl>
   {payment.options.map(option=><section key={option.id}><h2>{option.label}</h2><p style={{whiteSpace:'pre-line'}}>{option.instructions}</p><p>Use the reference above so the business can match your payment.</p></section>)}
   {payment.due>0&&!payment.options.length&&<p>Ask the business for payment instructions.</p>}
   {payment.due===0&&<p>No payment is due.</p>}
   <a className="btn" href={'/invoice/'+encodeURIComponent(token)}>View invoice</a>
  </section></main>;
 }
 return <main className="shared-sales-document">{kind==='invoice'&&current.status!=='paid'&&<a className="btn lime" href={'/invoice/'+encodeURIComponent(token)+'?payment=1'}>Pay now</a>}<p>Secure business document · use Print to save a PDF.</p>{canAccept&&<AcceptSharedQuote token={token}/>} {kind==='quote'&&status==='accepted'&&<p>Quotation accepted.</p>}<InvoicePaper invoice={current} profileUrl={data?.publicProfile.publishedUrl} receipt={kind==='receipt'} documentLabel={documentLabel}/></main>;
}
