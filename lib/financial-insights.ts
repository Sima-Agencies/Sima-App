import type {Workspace} from './workspace.ts';
import {invoiceAmounts} from './business-suite.ts';

export function financialInsights(data:Workspace,today=new Date().toISOString().slice(0,10)){
 const aging={current:0,oneToThirty:0,overThirty:0};
 let outstandingCount=0;
 for(const invoice of data.invoices){
  if(invoice.status==='draft'||invoice.status==='paid'||invoice.details?.voided)continue;
  const balance=invoiceAmounts(invoice.lines,invoice.details).balance;
  if(balance<=0)continue;
  outstandingCount++;
  const days=invoice.dueDate?Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(invoice.dueDate.slice(0,10)+'T00:00:00Z'))/86400000):0;
  if(!Number.isFinite(days)||days<=0)aging.current+=balance;
  else if(days<=30)aging.oneToThirty+=balance;
  else aging.overThirty+=balance;
 }
 const decided=data.quotes.filter(quote=>quote.documentType!=='proforma'&&['accepted','declined'].includes(quote.status));
 const accepted=decided.filter(quote=>quote.status==='accepted').length;
 const pending=data.quotes.filter(quote=>quote.documentType!=='proforma'&&quote.status==='sent').length;
 return {aging,outstandingCount,pendingQuotes:pending,quoteConversion:decided.length?Math.round(accepted/decided.length*100):null,decidedQuotes:decided.length};
}
