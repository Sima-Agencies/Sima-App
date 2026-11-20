import {invoiceDetailsSchema} from './business-suite.ts';
import type {Workspace} from './workspace.ts';

export type Invoice = Workspace['invoices'][number];
export type Quote = Workspace['quotes'][number];
export type SalesKind = 'invoice'|'quote'|'receipt';

export function nextSalesNumber(records: {number:string}[], prefix:string) {
  const highest = records.reduce((largest,{number})=>{
    const suffix = number.startsWith(prefix+'-') ? number.slice(prefix.length+1) : '';
    return /^\d{1,9}$/.test(suffix) ? Math.max(largest,Number(suffix)) : largest;
  },0);
  return prefix+'-'+String(highest+1).padStart(4,'0');
}

export function quoteAsInvoice(quote:Quote):Invoice {
  return {...quote,jobId:'',quoteId:'',dueDate:quote.validUntil||'',paidAt:'',status:quote.status==='draft'?'draft':'sent'};
}

export function draftSalesCopy(source:Invoice,number:string):Invoice {
  const details=invoiceDetailsSchema.parse(source.details||{colour:source.brand.primary});
  return {...structuredClone(source),id:crypto.randomUUID(),number,jobId:'',quoteId:'',status:'draft',
    createdAt:new Date().toISOString(),paidAt:'',details:{...details,issuedAt:'',payments:[],events:[],voided:false,signature:undefined}};
}
