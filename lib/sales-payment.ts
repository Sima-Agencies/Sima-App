import {invoiceAmounts} from './business-suite';
import type {Workspace} from './workspace';

type Invoice = Workspace['invoices'][number];
export type CollectionOption={id:'eft'|'payshap'|'card';label:string;instructions?:string;url?:string};
export interface PaymentProvider {
 options(invoice:Invoice,reference:string):CollectionOption[];
}
export const manualEftProvider:PaymentProvider={
 options(invoice){
  return invoice.details?.bank?.trim()?[{id:'eft',label:'Electronic funds transfer',instructions:invoice.details.bank}]:[];
 },
};

export async function invoicePayment(workspaceId:string,invoice:Invoice,provider:PaymentProvider=manualEftProvider){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(workspaceId+':'+invoice.id));
 const reference='SIMA-'+Array.from(new Uint8Array(bytes).slice(0,5),byte=>byte.toString(16).padStart(2,'0')).join('').toUpperCase();
 const amounts=invoiceAmounts(invoice.lines,invoice.details);
 const due=invoice.status==='paid'||invoice.details?.voided?0:amounts.balance;
 return {reference,total:amounts.total,due,options:due>0?provider.options(invoice,reference):[]};
}
