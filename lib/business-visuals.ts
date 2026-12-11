import type {Workspace} from './workspace.ts';
import {invoiceAmounts} from './business-suite.ts';

export function monthlyCashTrend(data:Workspace,today=new Date().toISOString().slice(0,10)){
 const anchor=new Date(today+'T12:00:00Z');
 const months=Array.from({length:6},(_,index)=>{const date=new Date(Date.UTC(anchor.getUTCFullYear(),anchor.getUTCMonth()-5+index,1));return {key:date.toISOString().slice(0,7),label:date.toLocaleString('en-ZA',{month:'short',timeZone:'UTC'}),receipts:0,expenses:0}});
 const month=(date:string)=>months.find(entry=>entry.key===date.slice(0,7));
 for(const invoice of data.invoices){
  if(invoice.details?.voided)continue;
  if(invoice.details?.payments?.length){for(const payment of invoice.details.payments){const entry=month(payment.date);if(entry)entry.receipts+=payment.amount}}
  else if(invoice.status==='paid'){const entry=month(invoice.paidAt||invoice.createdAt);if(entry)entry.receipts+=invoiceAmounts(invoice.lines,invoice.details).total}
 }
 // A recorded pro forma deposit is cash received even before the final invoice exists.
 // Once converted, the final invoice carries those same payments, so count them only there.
 for(const quote of data.quotes)if(quote.documentType==='proforma'&&quote.status==='sent'&&!quote.details?.voided){
  if(data.invoices.some(invoice=>invoice.quoteId===quote.id&&!invoice.details?.voided))continue;
  for(const payment of quote.details?.payments||[]){const entry=month(payment.date);if(entry)entry.receipts+=payment.amount}
 }
 for(const sale of data.posSales)if(sale.paymentStatus==='received'){const entry=month(sale.paidAt||sale.createdAt);if(entry)entry.receipts+=sale.items.reduce((sum,item)=>sum+item.total,0)}
 for(const record of data.operatingRecords||[])if(record.status==='completed'){
  const entry=month(record.date);if(!entry)continue;
  if(record.kind==='income')entry.receipts+=record.amount;
  if(record.kind==='expense')entry.expenses+=record.amount;
 }
 return months;
}
