'use client';

import {useState} from 'react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {SalesExamples} from './sales-examples';
import {ArrowUpRight,Copy,Plus,Share2} from 'lucide-react';
import {invoiceAmounts} from '../lib/business-suite';
import {money,type Workspace} from '../lib/workspace';
import type {SalesKind} from '../lib/sales-document';

type Props = {
  data:Workspace;
  kind:SalesKind;
  readOnly:boolean;
  onNew:(proforma?:boolean)=>void;
  onOpen:(id:string, mode?:'Share'|'Duplicate'|'Payments'|'Design')=>void;
  onAccept?:(id:string)=>void;
  onConvert?:(id:string)=>void;
};

export function SalesDocumentList({data,kind,readOnly,onNew,onOpen,onAccept,onConvert}:Props) {
  const [query,setQuery]=useState(''), [status,setStatus]=useState('');
  const documents = kind==='quote'?data.quotes:kind==='receipt'?data.invoices.filter(invoice=>invoice.status==='paid'):data.invoices;
  const title=kind==='quote'?'Quotations':kind==='receipt'?'Receipts':'Invoices';
  const customer=(doc:typeof documents[number])=>doc.customerSnapshot||data.contacts.find(contact=>contact.id===doc.customerId);
  const search=query.trim().toLowerCase();
  const rows=documents.filter(doc=>(!status||doc.status===status)&&
    [doc.number,doc.title,customer(doc)?.name,customer(doc)?.company].some(value=>value?.toLowerCase().includes(search)))
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const paymentStatus=(doc:typeof documents[number])=>{
    if(doc.details?.voided)return 'void';
    if(doc.status==='paid')return 'paid';
    const amounts=invoiceAmounts(doc.lines,doc.details);
    if(kind==='invoice'&&amounts.paid>0&&amounts.balance>0)return 'part paid';
    return doc.status==='sent'?'issued':doc.status;
  };
  const invoiceSeries=Array.from({length:6},(_,index)=>{const now=new Date(),month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-5+index,1)),key=month.toISOString().slice(0,7);return {label:month.toLocaleDateString('en-ZA',{month:'short',timeZone:'UTC'}),issued:data.invoices.filter(item=>item.status!=='draft'&&!item.details?.voided&&(item.details?.issuedAt||item.createdAt).slice(0,7)===key).reduce((sum,item)=>sum+invoiceAmounts(item.lines,item.details).total,0),received:data.invoices.reduce((sum,item)=>sum+(item.details?.payments||[]).filter(payment=>payment.date.slice(0,7)===key).reduce((part,payment)=>part+payment.amount,0)+(item.status==='paid'&&!item.details?.payments?.length&&item.paidAt.slice(0,7)===key?invoiceAmounts(item.lines,item.details).total:0),0)}});
  const activeInvoices=data.invoices.filter(item=>item.status!=='draft'&&!item.details?.voided),invoiceBalance=activeInvoices.reduce((sum,item)=>sum+(item.status==='paid'?0:invoiceAmounts(item.lines,item.details).balance),0),partPaid=activeInvoices.filter(item=>item.status!=='paid'&&invoiceAmounts(item.lines,item.details).paid>0).length;
  const actions=(doc:typeof documents[number])=><><button className="btn small" onClick={()=>onOpen(doc.id,'Design')}>Quick preview</button><button className="btn small" onClick={()=>onOpen(doc.id)}>Open / edit</button><button className="btn small" onClick={()=>onOpen(doc.id,'Share')}><Share2 size={14}/>{doc.status==='draft'?'Share':'Share / resend'}</button>{kind==='invoice'&&doc.status==='sent'&&!doc.details?.voided&&!readOnly&&<button className="btn small lime" onClick={()=>onOpen(doc.id,'Payments')}>Mark paid</button>}{kind==='invoice'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Payments')}>Payments &amp; receipt</button>}{kind==='quote'&&!readOnly&&doc.status==='sent'&&(!('documentType' in doc)||doc.documentType!=='proforma')&&onAccept&&<button className="btn small" onClick={()=>onAccept(doc.id)}>Accept quote</button>}{kind==='quote'&&!readOnly&&(doc.status==='accepted'||('documentType' in doc&&doc.documentType==='proforma'))&&onConvert&&<button className="btn small" onClick={()=>onConvert(doc.id)}>Convert to invoice</button>}{!readOnly&&kind!=='receipt'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Duplicate')}><Copy size={14}/>Duplicate</button>}</>;
  return <section className="panel sales-register">
    <header className="section-heading">
      <div><h3>{title}</h3><p>{kind==='receipt'?'Receipts for invoices you have marked paid.':'Find, open and share your saved documents.'}</p></div>
      {!readOnly&&kind!=='receipt'&&<div className="button-row"><button className="btn primary" onClick={()=>onNew()}><Plus size={16}/>New {kind==='quote'?'quotation':'invoice'}</button>{kind==='quote'&&<button className="btn" onClick={()=>onNew(true)}>New pro forma</button>}</div>}
    </header>
    {kind==='invoice'&&<div className="invoice-register-overview"><div className="invoice-register-stats"><article><small>Issued invoices</small><strong>{activeInvoices.length}</strong></article><article><small>Still to collect</small><strong>{money(invoiceBalance)}</strong></article><article><small>Part paid</small><strong>{partPaid}</strong></article></div><div className="invoice-register-chart"><h4>Invoiced and received · last six months</h4><div><ResponsiveContainer width="100%" height="100%"><AreaChart data={invoiceSeries} margin={{top:8,right:12,bottom:0,left:-10}}><defs><linearGradient id="invoiceIssuedFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#70558e" stopOpacity={.25}/><stop offset="100%" stopColor="#70558e" stopOpacity={0}/></linearGradient><linearGradient id="invoiceReceivedFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b3d928" stopOpacity={.24}/><stop offset="100%" stopColor="#b3d928" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e2dbe8"/><XAxis dataKey="label" tickLine={false} axisLine={false}/><YAxis tickLine={false} axisLine={false} tickFormatter={(value:number)=>value>=1000?Math.round(value/1000)+'k':String(value)}/><Tooltip formatter={(value,name)=>[money(Number(value)),name==='issued'?'Invoiced':'Received']}/><Area dataKey="issued" type="monotone" stroke="#70558e" fill="url(#invoiceIssuedFade)" strokeWidth={2.5}/><Area dataKey="received" type="monotone" stroke="#a5c72d" fill="url(#invoiceReceivedFade)" strokeWidth={2.5}/></AreaChart></ResponsiveContainer></div></div></div>}
    {kind!=='receipt'&&<SalesExamples quotation={kind==='quote'}/>}
    {documents.length>0&&<div className="sales-register-filters">
      <label>Search <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Number, title or customer"/></label>
      {kind!=='receipt'&&<label>Status <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{[...new Set(documents.map(doc=>doc.status))].map(state=><option value={state} key={state}>{state}</option>)}</select></label>}
      <small>{rows.length} of {documents.length} · {money(rows.reduce((sum,doc)=>sum+invoiceAmounts(doc.lines,doc.details).total,0))}</small>
    </div>}
    {rows.length>0?<><div className="sales-mobile-list">{rows.map(doc=><article className="sales-mobile-card" key={doc.id}><div className="sales-mobile-card-main"><div><button className="text-btn" onClick={()=>onOpen(doc.id)}>{doc.number}<ArrowUpRight size={14}/></button><small>{'documentType' in doc&&doc.documentType==='proforma'?'Pro forma · ':''}{doc.title}</small><time dateTime={doc.createdAt.slice(0,10)}>{doc.createdAt.slice(0,10)}</time></div><div className="sales-mobile-card-amount"><strong>{money(invoiceAmounts(doc.lines,doc.details).total)}</strong><span className="badge">{paymentStatus(doc)}</span></div></div><p className="sales-mobile-customer">{customer(doc)?.company||customer(doc)?.name||'No customer'}</p><div className="sales-mobile-card-footer"><button className="btn small" onClick={()=>onOpen(doc.id,'Design')}>Preview</button><button className="btn small" onClick={()=>onOpen(doc.id)}>Open</button>{kind==='invoice'&&doc.status==='sent'&&!doc.details?.voided&&!readOnly&&<button className="btn small lime" onClick={()=>onOpen(doc.id,'Payments')}>Mark paid</button>}<details><summary>More actions</summary><div className="sales-mobile-more">{actions(doc)}</div></details></div></article>)}</div><div className="table-scroll sales-table"><table>
      <thead><tr><th>Document</th><th>Customer</th><th>Total · ZAR</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{rows.map(doc=><tr key={doc.id}>
        <td><button className="text-btn" onClick={()=>onOpen(doc.id)}>{doc.number} <ArrowUpRight size={13}/></button><small>{'documentType' in doc&&doc.documentType==='proforma'?'Pro forma · ':''}{doc.title} · {doc.createdAt.slice(0,10)}</small></td>
        <td>{customer(doc)?.company||customer(doc)?.name||'—'}</td>
        <td>{money(invoiceAmounts(doc.lines,doc.details).total)}</td>
        <td><span className="badge">{paymentStatus(doc)}</span></td>
        <td><div className="sales-row-actions">{actions(doc)}</div></td>
      </tr>)}</tbody>
    </table></div></>:<p className="sales-register-empty">{documents.length?'No documents match your filters.':kind==='receipt'?'Record an invoice payment in full to create a receipt.':'Your saved documents will appear here.'}</p>}
  </section>;
}
