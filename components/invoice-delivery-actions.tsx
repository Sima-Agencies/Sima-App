'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {invoiceAmounts} from '../lib/business-suite';
import {formatDate,formatMoney} from '../lib/format';

type Invoice=Workspace['invoices'][number];
type Event={kind:string;at:string};

export function InvoiceDeliveryActions({invoice,workspace,readOnly,onPrint}:{invoice:Invoice;workspace:string;readOnly:boolean;onPrint:()=>void}){
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[events,setEvents]=useState<Event[]>([]);
 const currentDue=invoice.status==='paid'?0:invoiceAmounts(invoice.lines,invoice.details).balance;
 const endpoint='/api/invoice-share?workspace='+encodeURIComponent(workspace);
 const canShare=!readOnly&&invoice.status!=='draft'&&!invoice.details?.voided&&currentDue>0;
 async function prepare(purpose:'payment'|'reminder'){
  const pending=purpose==='reminder'?window.open('about:blank','_blank'):null;
  if(pending)pending.opener=null;
  setBusy(true);
  setMessage('');
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceId:invoice.id,kind:'invoice',purpose})});
   const result=await response.json() as {url?:string;error?:string};
   if(!response.ok||!result.url)throw Error(result.error||'Could not prepare the payment link.');
   if(purpose==='payment'){
    await navigator.clipboard.writeText(result.url);
    setMessage('Secure payment link copied.');
    return;
   }
   const text=[`A reminder from ${invoice.brand.business} about invoice ${invoice.number}.`,
    `Balance due: ${formatMoney(currentDue)}.`,`Due: ${invoice.dueDate?formatDate(invoice.dueDate):'on receipt'}.`,result.url].join('\n');
   let phone=(invoice.customerSnapshot?.phone||'').replace(/\D/g,'');
   if(phone.startsWith('0'))phone='27'+phone.slice(1);
   const link='https://wa.me/'+phone+'?text='+encodeURIComponent(text);
   if(pending)pending.location.href=link;
   else await navigator.clipboard.writeText(text);
   setMessage(pending?'Review and send the reminder in WhatsApp.':'Reminder copied for WhatsApp.');
  }catch(error){
   pending?.close();
   setMessage(error instanceof Error?error.message:'Could not prepare the reminder.');
  }finally{setBusy(false)}
 }
 async function loadEvents(){
  if(readOnly)return;
  try{
   const response=await fetch(endpoint+'&invoiceId='+encodeURIComponent(invoice.id),{cache:'no-store'});
   if(!response.ok)throw Error();
   const result=await response.json() as {events:Event[]};
   setEvents(result.events);
  }catch{setMessage('Could not load customer activity.')}
 }
 const tracking=[
  {at:invoice.createdAt,text:'Created'},
  ...(invoice.details?.issuedAt?[{at:invoice.details.issuedAt,text:'Issued'}]:[]),
  ...(invoice.details?.events||[]).filter(event=>!/issued/i.test(event.message)).map(event=>({at:event.at,text:event.message})),
  ...events.map(event=>({at:event.at,text:event.kind==='viewed'?'Viewed by customer':'WhatsApp reminder prepared'})),
  ...(invoice.paidAt?[{at:invoice.paidAt,text:'Marked paid'}]:[]),
 ].filter(event=>event.at).sort((a,b)=>a.at.localeCompare(b.at));
 return <>
  {canShare&&<><button type="button" className="btn small" disabled={busy} onClick={()=>void prepare('reminder')}>Send WhatsApp reminder</button>
   <button type="button" className="btn small" disabled={busy} onClick={()=>void prepare('payment')}>Copy pay link</button></>}
  <button type="button" className="btn small" onClick={onPrint}>Print / download PDF</button>
  <details className="invoice-tracking" onToggle={event=>{if(event.currentTarget.open)void loadEvents()}}>
   <summary>Tracking timeline</summary>
   <ol>{tracking.map((event,index)=><li key={index}><time dateTime={event.at}>{formatDate(event.at)}</time> · {event.text}</li>)}</ol>
  </details>
  {message&&<p role="status">{message}</p>}
 </>;
}
