'use client';

import {useState} from 'react';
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
  onOpen:(id:string, mode?:'Share'|'Duplicate'|'Payments')=>void;
};

export function SalesDocumentList({data,kind,readOnly,onNew,onOpen}:Props) {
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
  return <section className="panel sales-register">
    <header className="section-heading">
      <div><h3>{title}</h3><p>{kind==='receipt'?'Receipts for invoices you have marked paid.':'Find, open and share your saved documents.'}</p></div>
      {!readOnly&&kind!=='receipt'&&<div className="button-row"><button className="btn primary" onClick={()=>onNew()}><Plus size={16}/>New {kind==='quote'?'quotation':'invoice'}</button>{kind==='quote'&&<button className="btn" onClick={()=>onNew(true)}>New pro forma</button>}</div>}
    </header>
    {kind!=='receipt'&&<SalesExamples quotation={kind==='quote'}/>}
    {documents.length>0&&<div className="sales-register-filters">
      <label>Search <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Number, title or customer"/></label>
      {kind!=='receipt'&&<label>Status <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{[...new Set(documents.map(doc=>doc.status))].map(state=><option value={state} key={state}>{state}</option>)}</select></label>}
      <small>{rows.length} of {documents.length} · {money(rows.reduce((sum,doc)=>sum+invoiceAmounts(doc.lines,doc.details).total,0))}</small>
    </div>}
    {rows.length>0?<div className="table-scroll sales-table"><table>
      <thead><tr><th>Document</th><th>Customer</th><th>Total · ZAR</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{rows.map(doc=><tr key={doc.id}>
        <td><button className="text-btn" onClick={()=>onOpen(doc.id)}>{doc.number} <ArrowUpRight size={13}/></button><small>{'documentType' in doc&&doc.documentType==='proforma'?'Pro forma · ':''}{doc.title} · {doc.createdAt.slice(0,10)}</small></td>
        <td>{customer(doc)?.company||customer(doc)?.name||'—'}</td>
        <td>{money(invoiceAmounts(doc.lines,doc.details).total)}</td>
        <td><span className="badge">{paymentStatus(doc)}</span></td>
        <td><div className="sales-row-actions"><button className="btn small" onClick={()=>onOpen(doc.id,'Share')}><Share2 size={14}/>{doc.status==='draft'?'Share':'Share / resend'}</button>{kind==='invoice'&&invoiceAmounts(doc.lines,doc.details).paid>0&&<button className="btn small" onClick={()=>onOpen(doc.id,'Payments')}>Payment & receipt</button>}{!readOnly&&kind!=='receipt'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Duplicate')}><Copy size={14}/>Duplicate</button>}</div></td>
      </tr>)}</tbody>
    </table></div>:<p className="sales-register-empty">{documents.length?'No documents match your filters.':kind==='receipt'?'Record an invoice payment in full to create a receipt.':'Your saved documents will appear here.'}</p>}
  </section>;
}
