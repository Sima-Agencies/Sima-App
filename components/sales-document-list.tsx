'use client';

import {useState} from 'react';
import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {SalesExamples} from './sales-examples';
import {ArrowUpRight,Copy,Plus,Share2} from 'lucide-react';
import {invoiceAmounts} from '../lib/business-suite';
import {money,type Workspace} from '../lib/workspace';
import {displayDay,invoiceAgeing,invoiceAgeBucket} from '../lib/home-infographics';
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
  const [query,setQuery]=useState(''), [status,setStatus]=useState(''), [featuredId,setFeaturedId]=useState('');
  const [age,setAge]=useState(()=>typeof window==='undefined'?'':new URLSearchParams(window.location.search).get('age')||'');
  const documents = kind==='quote'?data.quotes:kind==='receipt'?data.invoices.filter(invoice=>invoice.status==='paid'):data.invoices;
  const title=kind==='quote'?'Quotations':kind==='receipt'?'Receipts':'Invoices';
  const customer=(doc:typeof documents[number])=>doc.customerSnapshot||data.contacts.find(contact=>contact.id===doc.customerId);
  const paymentStatus=(doc:typeof documents[number])=>{
    if(doc.details?.voided)return 'void';
    if(doc.status==='paid')return 'paid';
    const amounts=invoiceAmounts(doc.lines,doc.details);
    if(kind==='invoice'&&amounts.paid>0&&amounts.balance>0)return 'part paid';
    return doc.status==='sent'?'issued':doc.status;
  };
  const search=query.trim().toLowerCase();
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
  const rows=documents.filter(doc=>(!status||paymentStatus(doc)===status)&&(kind!=='invoice'||!age||doc.status!=='draft'&&doc.status!=='paid'&&!doc.details?.voided&&String(invoiceAgeBucket('dueDate' in doc&&typeof doc.dueDate==='string'?doc.dueDate:'',today))===age)&&
    [doc.number,doc.title,customer(doc)?.name,customer(doc)?.company].some(value=>value?.toLowerCase().includes(search)))
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const invoiceSeries=Array.from({length:6},(_,index)=>{const now=new Date(),month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-5+index,1)),key=month.toISOString().slice(0,7);return {label:month.toLocaleDateString('en-ZA',{month:'short',timeZone:'UTC'}),issued:data.invoices.filter(item=>item.status!=='draft'&&!item.details?.voided&&(item.details?.issuedAt||item.createdAt).slice(0,7)===key).reduce((sum,item)=>sum+invoiceAmounts(item.lines,item.details).total,0),received:data.invoices.reduce((sum,item)=>sum+(item.details?.payments||[]).filter(payment=>payment.date.slice(0,7)===key).reduce((part,payment)=>part+payment.amount,0)+(item.status==='paid'&&!item.details?.payments?.length&&item.paidAt.slice(0,7)===key?invoiceAmounts(item.lines,item.details).total:0),0)}});
  const activeInvoices=data.invoices.filter(item=>item.status!=='draft'&&!item.details?.voided),invoiceBalance=activeInvoices.reduce((sum,item)=>sum+(item.status==='paid'?0:invoiceAmounts(item.lines,item.details).balance),0),partPaid=activeInvoices.filter(item=>item.status!=='paid'&&invoiceAmounts(item.lines,item.details).paid>0).length;
  const nextMonth=new Date(today+'T12:00:00Z');nextMonth.setUTCDate(nextMonth.getUTCDate()+30);
  const dueSoon=activeInvoices.filter(item=>item.status!=='paid'&&item.dueDate&&item.dueDate.slice(0,10)>=today&&item.dueDate.slice(0,10)<=nextMonth.toISOString().slice(0,10)).reduce((sum,item)=>sum+invoiceAmounts(item.lines,item.details).balance,0);
  const overdue=invoiceAgeing(data,today).slice(1).reduce((sum,item)=>sum+item.amount,0);
  const paidDays=activeInvoices.filter(item=>item.status==='paid'&&item.paidAt).map(item=>Math.max(0,Math.floor((Date.parse(item.paidAt.slice(0,10)+'T12:00:00Z')-Date.parse((item.details?.issuedAt||item.createdAt).slice(0,10)+'T12:00:00Z'))/86400000)));
  const averagePaid=paidDays.length?Math.round(paidDays.reduce((sum,value)=>sum+value,0)/paidDays.length):null;
  const receivedThisMonth=invoiceSeries.at(-1)?.received||0;
  const outstandingDocuments=documents.filter(doc=>!doc.details?.voided&&doc.status!=='paid'&&doc.status!=='draft').sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const featured=outstandingDocuments.find(doc=>doc.id===featuredId)||outstandingDocuments[0];
  const actions=(doc:typeof documents[number])=><><button className="btn small" onClick={()=>onOpen(doc.id,'Design')}>Quick preview</button><button className="btn small" onClick={()=>onOpen(doc.id)}>Open / edit</button><button className="btn small" onClick={()=>onOpen(doc.id,'Share')}><Share2 size={14}/>{doc.status==='draft'?'Share':'Share / resend'}</button>{kind==='invoice'&&doc.status==='sent'&&!doc.details?.voided&&!readOnly&&<button className="btn small lime" onClick={()=>onOpen(doc.id,'Payments')}>Mark paid</button>}{kind==='invoice'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Payments')}>Payments &amp; receipt</button>}{kind==='quote'&&!readOnly&&doc.status==='sent'&&(!('documentType' in doc)||doc.documentType!=='proforma')&&onAccept&&<button className="btn small" onClick={()=>onAccept(doc.id)}>Accept quote</button>}{kind==='quote'&&'documentType' in doc&&doc.documentType==='proforma'&&!readOnly&&doc.status==='sent'&&<button className="btn small lime" onClick={()=>onOpen(doc.id,'Payments')}>Record deposit</button>}{kind==='quote'&&'documentType' in doc&&doc.documentType==='proforma'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Payments')}>Payments</button>}{kind==='quote'&&!readOnly&&(doc.status==='accepted'||('documentType' in doc&&doc.documentType==='proforma'&&doc.status==='sent'))&&onConvert&&<button className="btn small" onClick={()=>onConvert(doc.id)}>{'documentType' in doc&&doc.documentType==='proforma'?'Convert to final invoice':'Prepare pro forma'}</button>}{!readOnly&&kind!=='receipt'&&<button className="btn small" onClick={()=>onOpen(doc.id,'Duplicate')}><Copy size={14}/>Duplicate</button>}</>;
  return <section className="panel sales-register">
    <header className="section-heading">
      <div><h3>{title}</h3><p>{kind==='receipt'?'Receipts for invoices you have marked paid.':'Find, open and share your saved documents.'}</p></div>
      {!readOnly&&kind!=='receipt'&&<div className="button-row"><button className="btn primary" onClick={()=>onNew()}><Plus size={16}/>New {kind==='quote'?'quotation':'invoice'}</button>{kind==='quote'&&<button className="btn" onClick={()=>onNew(true)}>New pro forma</button>}</div>}
    </header>
    {kind==='invoice'&&<div className="invoice-register-overview"><div className="invoice-register-stats">
      <article><small>Overdue</small><strong>{money(overdue)}</strong><span>Issued invoices past their due date</span></article>
      <article><small>Due in the next 30 days</small><strong>{money(dueSoon)}</strong><span>Outstanding balances due soon</span></article>
      <article><small>Average time to get paid</small><strong>{averagePaid===null?'—':averagePaid+' days'}</strong><span>{paidDays.length?paidDays.length+' paid invoices':'No completed payments yet'}</span></article>
      <article><small>Payments recorded this month</small><strong>{money(receivedThisMonth)}</strong><span>Recorded payments, not provider settlements</span></article>
    </div><div className="invoice-register-chart"><h4>Invoiced and received · last six months</h4><div><ResponsiveContainer width="100%" height="100%"><AreaChart data={invoiceSeries} margin={{top:8,right:12,bottom:0,left:-10}}><defs><linearGradient id="invoiceIssuedFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--new-primary)" stopOpacity={.25}/><stop offset="100%" stopColor="var(--new-primary)" stopOpacity={0}/></linearGradient><linearGradient id="invoiceReceivedFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--new-lime)" stopOpacity={.24}/><stop offset="100%" stopColor="var(--new-lime)" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--new-line)"/><XAxis dataKey="label" tickLine={false} axisLine={false}/><YAxis tickLine={false} axisLine={false} tickFormatter={(value:number)=>value>=1000?Math.round(value/1000)+'k':String(value)}/><Tooltip formatter={(value,name)=>[money(Number(value)),name==='issued'?'Invoiced':'Received']}/><Area dataKey="issued" type="monotone" stroke="var(--new-primary)" fill="url(#invoiceIssuedFade)" strokeWidth={2.5}/><Area dataKey="received" type="monotone" stroke="var(--new-lime)" fill="url(#invoiceReceivedFade)" strokeWidth={2.5}/></AreaChart></ResponsiveContainer></div></div></div>}
    {kind!=='receipt'&&outstandingDocuments.length>0&&featured&&<section className="new-look-document-board" aria-label={kind==='invoice'?'Outstanding invoices':'Open quotations'}><div className="new-look-document-list"><h4>{kind==='invoice'?'Outstanding invoices':'Open quotations'}</h4>{outstandingDocuments.slice(0,6).map(doc=><button type="button" key={doc.id} className={featured.id===doc.id?'selected':''} onClick={()=>setFeaturedId(doc.id)} aria-pressed={featured.id===doc.id}><span className="new-look-document-avatar">{(customer(doc)?.company||customer(doc)?.name||'?').slice(0,2).toUpperCase()}</span><span className="new-look-document-name"><b>{doc.number}</b><small>{customer(doc)?.company||customer(doc)?.name||'No customer'} · {paymentStatus(doc)}</small></span><strong>{money(invoiceAmounts(doc.lines,doc.details).balance)}</strong></button>)}</div><div className="new-look-document-detail"><span className="eyebrow">{kind==='invoice'?'INVOICE':'QUOTATION'} · {paymentStatus(featured)}</span><h4>{featured.number}</h4><p>{customer(featured)?.company||customer(featured)?.name||'No customer'}</p><p className="new-look-document-title">{featured.title}</p><div className="new-look-document-total"><span>{kind==='invoice'?'Balance due':'Quoted total'}</span><strong>{money(invoiceAmounts(featured.lines,featured.details).balance)}</strong></div><div className="new-look-document-actions"><button className="btn" onClick={()=>onOpen(featured.id,'Design')}>Preview</button><button className="btn" onClick={()=>onOpen(featured.id)}>Open</button>{kind==='invoice'&&featured.status==='sent'&&!readOnly&&<button className="btn lime" onClick={()=>onOpen(featured.id,'Payments')}>Record payment</button>}{kind==='quote'&&featured.status==='sent'&&!readOnly&&onAccept&&<button className="btn lime" onClick={()=>onAccept(featured.id)}>Accept quote</button>}</div></div></section>}
    {kind!=='receipt'&&<SalesExamples quotation={kind==='quote'}/>}
    {documents.length>0&&<div className="sales-register-filters">
      <label>Search <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Number, title or customer"/></label>
      {kind!=='receipt'&&<label>Status <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{[...new Set(documents.map(paymentStatus))].map(state=><option value={state} key={state}>{state}</option>)}</select></label>}
      {kind==='invoice'&&<label>Age <select value={age} onChange={e=>setAge(e.target.value)}><option value="">All ages</option>{invoiceAgeing(data,today).map((bucket,index)=><option value={String(index)} key={bucket.label}>{bucket.label}</option>)}</select></label>}
      <small>{rows.length} of {documents.length} · {money(rows.reduce((sum,doc)=>sum+invoiceAmounts(doc.lines,doc.details).total,0))}</small>
    </div>}
    {rows.length>0?<><div className="sales-mobile-list">{rows.map(doc=><article className="sales-mobile-card" key={doc.id}><div className="sales-mobile-card-main"><div><button className="text-btn" onClick={()=>onOpen(doc.id)}>{doc.number}<ArrowUpRight size={14}/></button><small>{'documentType' in doc&&doc.documentType==='proforma'?'Pro forma · ':''}{doc.title}</small><time dateTime={displayDay(doc.createdAt)}>{displayDay(doc.createdAt)}</time></div><div className="sales-mobile-card-amount"><strong>{money(invoiceAmounts(doc.lines,doc.details).total)}</strong><span className="badge">{paymentStatus(doc)}</span></div></div><p className="sales-mobile-customer">{customer(doc)?.company||customer(doc)?.name||'No customer'}</p><div className="sales-mobile-card-footer"><button className="btn small" onClick={()=>onOpen(doc.id,'Design')}>Preview</button><button className="btn small" onClick={()=>onOpen(doc.id)}>Open</button>{kind==='invoice'&&doc.status==='sent'&&!doc.details?.voided&&!readOnly&&<button className="btn small lime" onClick={()=>onOpen(doc.id,'Payments')}>Mark paid</button>}<details><summary>More actions</summary><div className="sales-mobile-more">{actions(doc)}</div></details></div></article>)}</div><div className="table-scroll sales-table"><table>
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
