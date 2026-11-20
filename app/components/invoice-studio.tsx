'use client';
import { useState,type CSSProperties } from 'react';
import { Plus,X,Copy,Download,ArrowUp,ArrowDown,Mail,MessageCircle,Check } from 'lucide-react';
import { WorkflowDraft } from './workflow-draft';
import { newCrmDeal } from '../lib/crm';
import { nextSalesNumber,draftSalesCopy,quoteAsInvoice,type Invoice,type SalesKind } from '../lib/sales-document';
import { money,lineSchema,type Workspace } from '../lib/workspace';
import { invoiceDetailsSchema,invoiceAmounts,invoiceState } from '../lib/business-suite';
type Contact=Workspace['contacts'][number];
export function InvoicePaper({invoice,receipt=false,documentLabel}:{invoice:Invoice,receipt?:boolean,documentLabel?:string}){
 const d=invoiceDetailsSchema.parse(invoice.details||{colour:invoice.brand.primary}),a=invoiceAmounts(invoice.lines,d);
 return <article className={'paper invoice-paper invoice-'+d.template} style={{'--client-colour':d.colour,fontFamily:d.font==='serif'?'Georgia,serif':'Arial,sans-serif'} as CSSProperties}>
 <header className={'sales-header logo-'+d.logoPosition}><div>{invoice.brand.logo&&<img src={invoice.brand.logo} alt={invoice.brand.business}/>}<h2>{invoice.brand.business}</h2><p>{invoice.brand.tagline}</p><small>{invoice.brand.email} {invoice.brand.phone}</small></div><div><b>{documentLabel||(receipt?'RECEIPT':d.voided?'VOID INVOICE':'INVOICE')}</b><p>{invoice.number}</p>{invoice.status==='draft'&&<small>DRAFT</small>}</div></header>
 <div className="paper-parties"><div><small>{documentLabel?'PREPARED FOR':'BILL TO'}</small><h3>{invoice.customerSnapshot?.company||invoice.customerSnapshot?.name||'Choose a customer'}</h3>{invoice.customerSnapshot?.company&&<p>{invoice.customerSnapshot.name}</p>}<p>{invoice.customerSnapshot?.email}</p></div><div><small>ISSUED</small><b>{(d.issuedAt||invoice.createdAt).slice(0,10)}</b><small>{documentLabel?'VALID UNTIL':'DUE'}</small><b>{invoice.dueDate||(documentLabel?'—':'On receipt')}</b>{d.reference&&<><small>REFERENCE</small><b>{d.reference}</b></>}</div></div>
 <h3>{invoice.title||'Your invoice title'}</h3><table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>{invoice.lines.map((l,i)=><tr key={i}><td>{l.description||'Item description'}{l.detail&&<p className="paper-item-detail">{l.detail}</p>}</td><td>{l.quantity}{l.unit&&<small className="paper-item-unit">{l.unit}</small>}</td><td>{money(l.rate)}</td><td>{money(invoiceAmounts([l]).total)}</td></tr>)}</tbody></table>
 <div className="invoice-totals"><p><span>Subtotal</span><b>{money(a.subtotal)}</b></p>{d.discount>0&&<p><span>Discount ({d.discount}%)</span><b>−{money(a.discount)}</b></p>}{d.taxRate>0&&<p><span>Tax ({d.taxRate}%)</span><b>{money(a.tax)}</b></p>}<p className="grand"><span>Total · ZAR</span><strong>{money(a.total)}</strong></p>{!documentLabel&&<><p><span>Payments recorded</span><b>{money(invoice.status==='paid'?a.total:a.paid)}</b></p><p><span>Balance due</span><strong>{money(invoice.status==='paid'?0:a.balance)}</strong></p></>}</div>
 {!receipt&&d.bank&&<section><h4>Payment details</h4><p>{d.bank}</p></section>}{receipt&&<section><h4>Payment received</h4><p>{invoice.paidAt.slice(0,10)} · {money(a.total)}</p>{d.payments.map(p=><p key={p.id}>{p.date} · {money(p.amount)} {p.reference}</p>)}</section>}{invoice.notes&&<section><h4>Notes</h4><p>{invoice.notes}</p></section>}{d.terms&&<section><h4>Terms & conditions</h4><p>{d.terms}</p></section>}<footer>{d.footer}{d.reviewUrl&&<p className="invoice-review-callout"><a href={d.reviewUrl+'#reviews'}>Share your experience with {invoice.brand.business} ↗</a><br/><small>Customer feedback on our business profile. Feedback does not verify payment or compliance.</small></p>}</footer>
 </article>;
}
export function InvoiceStudio({data,id,onSave,onClose,workspace,demo,readOnly=false,kind='invoice',proforma=false,initialTab='Edit',customerId='',onAccept,onConvert,onReceipt}:{
 data:Workspace;id?:string;onSave:(w:Workspace)=>Promise<boolean>;onClose:()=>void;workspace:string;demo:boolean;
 customerId?:string;readOnly?:boolean;kind?:SalesKind;proforma?:boolean;initialTab?:'Edit'|'Share'|'Duplicate';onAccept?:(id:string)=>void;onConvert?:(id:string)=>void;onReceipt?:(id:string)=>void
}){
 const isQuote=kind==='quote', receiptMode=kind==='receipt';
 const quote=isQuote?data.quotes.find(q=>q.id===id):undefined;
 const isProforma=proforma||quote?.documentType==='proforma';
 const label=isQuote?(isProforma?'Pro forma invoice':'Quotation'):receiptMode?'Receipt':'Invoice';
 const noun=label.toLowerCase();
 const records=isQuote?data.quotes:data.invoices;
 const prefix=isQuote?(isProforma?'PRO':'QUO'):'INV';
 const existing=quote?quoteAsInvoice(quote):data.invoices.find(i=>i.id===id);
 const [invoice,setInvoice]=useState<Invoice>(()=>{
  if(existing){
   const source={...structuredClone(existing),customerSnapshot:existing.customerSnapshot||(existing.status==='draft'?data.contacts.find(c=>c.id===existing.customerId):undefined)};
   return initialTab==='Duplicate'?draftSalesCopy(source,nextSalesNumber(records,prefix)):source;
  }
  return {id:crypto.randomUUID(),jobId:'',quoteId:'',customerId,customerSnapshot:data.contacts.find(c=>c.id===customerId),number:nextSalesNumber(records,prefix),title:'',
   lines:[{description:'',quantity:1,rate:0}],notes:'',status:'draft',createdAt:new Date().toISOString(),dueDate:'',paidAt:'',brand:{...data.brand},
   details:invoiceDetailsSchema.parse({...data.invoiceTemplate,bank:data.businessDetails?.banking||data.invoiceTemplate?.bank||'',
    colour:data.invoiceTemplate?.colour||data.brand.primary,font:data.invoiceTemplate?.font||data.brand.font,reviewUrl:data.publicProfile.publishedUrl||'',
    ...(isQuote?{terms:''}:{}),payments:[],events:[],issuedAt:'',voided:false})};
 });
 const [tab,setTab]=useState<string>(initialTab==='Duplicate'?'Edit':initialTab),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),
  [share,setShare]=useState(''),[payment,setPayment]=useState(''),[reference,setReference]=useState('');
 const [contactMode,setContactMode]=useState<'add'|'edit'|null>(null);
 const [contactDraft,setContactDraft]=useState<Contact>({id:'',name:'',company:'',email:'',phone:''});
 const [pendingContact,setPendingContact]=useState<Contact|null>(null);
 const details=invoiceDetailsSchema.parse(invoice.details||{colour:invoice.brand.primary,...(isQuote?{terms:''}:{})});
 const amounts=invoiceAmounts(invoice.lines,details);
 const locked=invoice.status!=='draft'||readOnly||receiptMode;
 const currentQuote=data.quotes.find(q=>q.id===invoice.id);
 function startContact(mode:'add'|'edit'){
  setContactDraft(mode==='edit'&&invoice.customerSnapshot?{...invoice.customerSnapshot}:{id:crypto.randomUUID(),name:'',company:'',email:'',phone:''});
  setContactMode(mode);
 }
 function applyContact(){
  if(!contactDraft.name.trim()&&!contactDraft.company.trim()){setMessage('Add a customer name or business name.');return;}
  if(contactDraft.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactDraft.email)){setMessage('Enter a valid customer email address.');return;}
  const contact={...contactDraft,name:contactDraft.name.trim()||contactDraft.company.trim(),company:contactDraft.company.trim(),email:contactDraft.email.trim()};
  setPendingContact(contact);patch({customerId:contact.id,customerSnapshot:contact});setContactMode(null);setMessage('Customer added to this draft. Save to update your records.');
 }
 const patch=(p:Partial<Invoice>)=>setInvoice(x=>({...x,...p}));
 const detail=(p:Partial<typeof details>)=>{const checked=invoiceDetailsSchema.safeParse({...details,...p});if(checked.success)patch({details:checked.data});else setMessage('Check the value. Discount and tax must be between 0 and 100%.');};
 async function persist(next=invoice){
  if(readOnly||receiptMode)return false;
  if(!next.brand.business.trim()){setMessage('Add your business name to the brand kit before saving.');return false;}
  if(!next.customerId||!next.title.trim()||!next.number.trim()||next.lines.some(line=>!line.description.trim()||!lineSchema.safeParse(line).success)){
   setMessage('Add a customer, document number, title and valid items before saving.');return false;
  }
  if(records.some(item=>item.id!==next.id&&item.number===next.number)){setMessage('This document number already exists. Choose another.');return false;}
  const newContact=pendingContact?.id===next.customerId&&pendingContact;
  const contactExists=data.contacts.some(c=>c.id===next.customerId);
  if(newContact&&!contactExists&&data.contacts.length>=500){setMessage('The workspace has reached its customer limit.');return false;}
  const contacts=newContact?(contactExists?data.contacts.map(c=>c.id===newContact.id?newContact:c):[...data.contacts,newContact]):data.contacts;
  let updated={...data,contacts};
  if(isQuote){
   const quote={...next,documentType:isProforma?'proforma' as const:'quotation' as const,validUntil:next.dueDate,
    status:next.status==='draft'?'draft' as const:currentQuote?.status==='accepted'||currentQuote?.status==='declined'?currentQuote.status:'sent' as const};
   updated.quotes=currentQuote?data.quotes.map(q=>q.id===next.id?quote:q):[...data.quotes,quote];
   const deals=data.crmDeals||[];
   if(newContact&&!contactExists&&(!isProforma)){
    if(deals.length>=500){setMessage('The sales pipeline has reached its lead limit.');return false;}
    updated.crmDeals=[...deals,{...newCrmDeal(next.customerId,next.title.trim()),quoteId:next.id,source:'Quotation',value:invoiceAmounts(next.lines,next.details).total}];
   }
  }else{
   updated.invoices=data.invoices.some(i=>i.id===next.id)?data.invoices.map(i=>i.id===next.id?next:i):[...data.invoices,next];
  }
  setBusy(true);try{
   const ok=await onSave(updated);
   if(ok){setInvoice(next);setPendingContact(null);setMessage(label+' saved.');}
   else setMessage('The document was not saved. Review the workspace notification and try again.');
   return ok;
  }finally{setBusy(false);}
 }
 async function issue(){const at=new Date().toISOString();await persist({...invoice,status:'sent',details:{...details,issuedAt:details.issuedAt||at,events:[...details.events,{at,message:label+' issued'}]}});}
 async function makeLink(){
  if(demo){setMessage('Use Print / PDF to share this demo document.');return '';}
  if(invoice.status==='draft'){setMessage('Issue and save the '+noun+' to create a sharing link.');return '';}
  setBusy(true);try{
   const r=await fetch('/api/invoice-share?workspace='+encodeURIComponent(workspace),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceId:invoice.id,kind})});
   const v=await r.json() as {error?:string;url:string};if(!r.ok)throw Error(v.error);
   setShare(v.url);setMessage('Secure link created for 7 days.');return v.url;
  }catch(e){setMessage(e instanceof Error?e.message:'Unable to create a sharing link.');return '';}finally{setBusy(false);}
 }
 function shareText(url:string){return `Hello ${invoice.customerSnapshot?.name||''},
Please find ${noun} ${invoice.number} from ${invoice.brand.business}.
Total: ${money(amounts.total)}.${isQuote||receiptMode?'':' Balance: '+money(invoice.status==='paid'?0:amounts.balance)+'.'}
${url}
Thank you.`;}
 async function handoff(channel:'email'|'whatsapp'){
  const windowRef=channel==='whatsapp'?window.open('about:blank','_blank'):null;
  if(windowRef)windowRef.opener=null;
  const url=share||await makeLink();if(!url){windowRef?.close();return;}
  const text=shareText(url);
  if(channel==='email')location.href=`mailto:${encodeURIComponent(invoice.customerSnapshot?.email||'')}?subject=${encodeURIComponent(label+' '+invoice.number+' · '+invoice.brand.business)}&body=${encodeURIComponent(text)}`;
  else if(windowRef)windowRef.location.href='https://wa.me/?text='+encodeURIComponent(text);
  else {setMessage('Your browser blocked WhatsApp. Copy the prepared message below.');return;}
  setMessage('Message prepared. Review and send it in '+(channel==='email'?'your email app':'WhatsApp')+'.');
 }
 const move=(i:number,delta:number)=>{const lines=[...invoice.lines];[lines[i],lines[i+delta]]=[lines[i+delta],lines[i]];patch({lines});};
 return <div className="studio-backdrop sale-studio" role="dialog" aria-modal="true" aria-label={label+' studio'}>
 <header className="studio-toolbar"><div><small>SALES DOCUMENTS</small><h2>{label} <span className="badge">{isQuote?currentQuote?.status||invoice.status:invoiceState(invoice)}</span></h2></div>
 <nav className="studio-tabs" aria-label="Document actions">{(receiptMode?['Edit','Share']:isQuote?['Edit','Design','Terms','Share']:['Edit','Design','Terms','Payments','Share']).map(t=><button key={t} aria-pressed={tab===t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{receiptMode&&t==='Edit'?'Receipt':t}</button>)}</nav>
 <div className="studio-actions"><button className="btn" onClick={()=>window.print()}><Download size={16}/>Print / PDF</button>{!locked&&<button className="btn primary" disabled={busy} onClick={()=>persist()}><Check size={16}/>Save draft</button>}<button className="icon-button" aria-label="Close document" onClick={onClose}><X/></button></div></header>
 {message&&<p role="status" className="suite-notice sale-notice">{message}</p>}
 <div className={'studio-layout '+(tab==='Edit'?'sale-edit-layout':'sale-settings-layout')}>
 {tab!=='Edit'&&<aside className="studio-editor sale-side"> {tab==='Design'&&<fieldset disabled={locked||busy}><h3>Make it yours.</h3><p>Your business brand is the starting point.</p><label>Template<select value={details.template} onChange={e=>detail({template:e.target.value as typeof details.template})}>{['modern','classic','minimal'].map(t=><option key={t}>{t}</option>)}</select></label><label>Accent colour<input type="color" value={details.colour} onChange={e=>detail({colour:e.target.value})}/></label><label>Typography<select value={details.font} onChange={e=>detail({font:e.target.value as 'sans'|'serif'})}><option value="sans">Clean sans serif</option><option value="serif">Classic serif</option></select></label><label>Logo placement<select value={details.logoPosition} onChange={e=>detail({logoPosition:e.target.value as 'left'|'right'})}><option value="left">Left</option><option value="right">Right</option></select></label><label>Footer<input maxLength={200} value={details.footer} onChange={e=>detail({footer:e.target.value})}/></label><button className="btn" onClick={async()=>{if(await onSave({...data,invoiceTemplate:{...details,payments:[],events:[],issuedAt:'',voided:false}}))setMessage('Template saved for future invoices.');}}>Save as my default template</button></fieldset>}
 {tab==='Terms'&&<fieldset disabled={locked||busy}><label>Payment / bank details<textarea maxLength={4000} value={details.bank} onChange={e=>detail({bank:e.target.value})}/></label><label>Terms & conditions<textarea rows={8} maxLength={4000} value={details.terms} onChange={e=>detail({terms:e.target.value})}/></label><label>Document notes<textarea maxLength={2000} value={invoice.notes} onChange={e=>patch({notes:e.target.value})}/></label></fieldset>}
 {tab==='Payments'&&<>{invoice.status==='paid'&&<><p>Payment recorded in full.</p>{onReceipt&&<button className="btn primary" onClick={()=>onReceipt(invoice.id)}>Open and share receipt</button>}</>}<h3>{money(invoice.status==='paid'?0:amounts.balance)} outstanding</h3><p className="muted">Payments below are recorded manually, not verified by a bank.</p>{details.payments.map(p=><div className="payment-row" key={p.id}><b>{money(p.amount)}</b><span>{p.date} · {p.reference}</span></div>)}{invoice.status!=='draft'&&invoice.status!=='paid'&&!details.voided&&!readOnly&&<form onSubmit={async e=>{e.preventDefault();const amount=Number(payment);if(!Number.isFinite(amount)||amount<=0||amount>amounts.balance||Math.abs(amount*100-Math.round(amount*100))>1e-6){setMessage('Enter a payment greater than zero and no larger than the balance.');return;}const at=new Date().toISOString();const next={...invoice,status:amount===amounts.balance?'paid' as const:invoice.status,paidAt:amount===amounts.balance?at:'',details:{...details,payments:[...details.payments,{id:crypto.randomUUID(),amount,date:at.slice(0,10),reference}],events:[...details.events,{at,message:'Payment manually recorded: '+money(amount)}]}};if(await persist(next)){setPayment('');setReference('');}}}><button type="button" className="text-btn" onClick={()=>setPayment(String(amounts.balance))}>Use full balance</button><label>Payment amount<input required type="number" min="0.01" max={amounts.balance} step="0.01" value={payment} onChange={e=>setPayment(e.target.value)}/></label><label>Reference<input maxLength={200} value={reference} onChange={e=>setReference(e.target.value)}/></label><button className="btn primary" disabled={busy}>Record payment</button></form>}<h4>Activity</h4>{details.events.map((e,i)=><p className="muted" key={i}>{e.at.slice(0,10)} · {e.message}</p>)}</>}
 {tab==='Share'&&<><h3>Share {noun}</h3><label>Message preview<textarea readOnly rows={7} value={shareText(share||(demo?'[Demonstration link]':'[Create a secure link below]'))}/></label>{invoice.status==='draft'&&!readOnly&&<><p>Issue the document to save and lock its details for sharing.</p><button className="btn primary" disabled={busy} onClick={issue}>Issue {noun}</button></>}<button className="btn" onClick={()=>window.print()}><Download size={16}/>Print / save as PDF</button><button className="btn" disabled={busy||readOnly} onClick={()=>handoff('email')}><Mail size={16}/>Prepare email</button><button className="btn" disabled={busy||readOnly} onClick={()=>handoff('whatsapp')}><MessageCircle size={16}/>Share via WhatsApp</button><button className="btn" disabled={busy||readOnly} onClick={async()=>{const url=share||await makeLink();if(url)try{await navigator.clipboard.writeText(url);setMessage('Link copied.');}catch{setMessage('Copy the link below.');}}}>Copy secure link</button>{share&&<><input aria-label="Document sharing link" readOnly value={share}/><button className="btn" onClick={async()=>{const r=await fetch('/api/invoice-share?workspace='+encodeURIComponent(workspace),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceId:invoice.id,kind})});if(r.ok){setShare('');setMessage('Sharing links revoked.');}else setMessage('Unable to revoke. Please retry.');}}>Revoke sharing links</button></>}<p className="muted">Email and WhatsApp open for you to review and send. PDF files can be attached in your messaging app. Links expire after 7 days and follow this site’s access restrictions.</p>
 {!readOnly&&!receiptMode&&<button className="btn" onClick={()=>{setInvoice(draftSalesCopy(invoice,nextSalesNumber(records,prefix)));setShare('');setTab('Edit');setMessage('Duplicate prepared. Save it as a new '+noun+'.');}}><Copy size={16}/>Duplicate {noun}</button>}
 {!isQuote&&!receiptMode&&invoice.status!=='draft'&&invoice.status!=='paid'&&!details.voided&&!readOnly&&<button className="btn" disabled={busy} onClick={async()=>{if(confirm('Void this invoice? Its record and payments will be retained.'))await persist({...invoice,details:{...details,voided:true,events:[...details.events,{at:new Date().toISOString(),message:'Invoice voided'}]}});}}>Void invoice</button>}</>}
{tab==='Share'&&isQuote&&!readOnly&&currentQuote&&invoice.status!=='draft'&&<>
 {!isProforma&&currentQuote.status==='sent'&&onAccept&&<button className="btn" onClick={()=>onAccept(invoice.id)}>Accept &amp; create project</button>}
 {(isProforma||currentQuote.status==='accepted')&&onConvert&&<button className="btn" onClick={()=>onConvert(invoice.id)}>Convert to invoice</button>}
 </>}
</aside>}
 {tab==='Edit'&&!locked?<div className="sale-edit-sheet">
 <fieldset disabled={busy}>
 <div className="sale-sheet-heading"><h2>{label}</h2><label>Document title<input maxLength={200} value={invoice.title} placeholder="e.g. Website design and development" onChange={e=>patch({title:e.target.value})}/></label></div>
 <div className="sale-sheet-meta"><div><label>Document date<input type="date" value={(details.issuedAt||invoice.createdAt).slice(0,10)} onChange={e=>detail({issuedAt:e.target.value})}/></label><label>Document number<input maxLength={40} value={invoice.number} onChange={e=>patch({number:e.target.value})}/></label><label>{isQuote?'Valid until':'Due date'}<input type="date" value={invoice.dueDate} onChange={e=>patch({dueDate:e.target.value})}/></label><label>Customer / PO reference<input maxLength={200} value={details.reference} onChange={e=>detail({reference:e.target.value})}/></label></div>
 <div className="sale-brand-mark">{invoice.brand.logo?<img src={invoice.brand.logo} alt={invoice.brand.business}/>:<strong>{invoice.brand.business}</strong>}</div></div>
 <div className="sale-parties"><section><h3>From</h3><b>{invoice.brand.business}</b><p>{invoice.brand.email}</p><p>{invoice.brand.phone}</p></section>
 <section><h3>{isQuote?'Prepared for':'Bill to'}</h3><label>Customer<select value={invoice.customerId} onChange={e=>patch({customerId:e.target.value,customerSnapshot:(pendingContact?.id===e.target.value?pendingContact:data.contacts.find(c=>c.id===e.target.value))||undefined})}><option value="">Select customer</option>{data.contacts.filter(c=>c.id!==pendingContact?.id).map(c=><option key={c.id} value={c.id}>{c.company||c.name}</option>)}{pendingContact&&<option value={pendingContact.id}>{pendingContact.company||pendingContact.name}</option>}</select></label>
 {invoice.customerSnapshot&&<p>{invoice.customerSnapshot.email||invoice.customerSnapshot.name}</p>}
 <div className="button-row"><button className="btn" onClick={()=>startContact('add')}><Plus size={15}/>Add customer</button>{invoice.customerSnapshot&&<button className="text-btn" onClick={()=>startContact('edit')}>Edit customer</button>}</div>
 {contactMode&&<div className="sale-contact-editor">
 {(['name','company','email','phone'] as const).map((key,i)=><label key={key}>{['Contact name','Business name','Email','Phone'][i]}<input type={key==='email'?'email':key==='phone'?'tel':'text'} value={contactDraft[key]} maxLength={[120,160,160,60][i]} onChange={e=>setContactDraft({...contactDraft,[key]:e.target.value})}/></label>)}
 <div className="button-row"><button className="btn primary" onClick={applyContact}>Use customer</button><button className="btn" onClick={()=>setContactMode(null)}>Cancel</button></div></div>}</section></div>
 <WorkflowDraft kind="salesDocument" readOnly={demo} context={JSON.stringify({kind:label,business:invoice.brand.business,title:invoice.title,items:invoice.lines.map(l=>l.description),notes:invoice.notes}).slice(0,14000)} onUse={suggestion=>{
  const suggested=(suggestion.items||'').split(/\r?\n/).map(line=>line.replace(/^\s*(?:[-•*]|\d+[.)])\s*/,'').trim().slice(0,300)).filter(Boolean);
  const current=invoice.lines.filter(l=>l.description.trim()||l.rate);
  patch({title:suggestion.title||invoice.title,notes:suggestion.notes||invoice.notes,
    lines:suggested.length?[...current,...suggested.map(description=>({description,quantity:1,rate:0}))].slice(0,50):invoice.lines});
  setMessage('Draft wording added. Review descriptions, quantities and prices before issuing.');
 }}/>
 <div className="sale-item-header"><h3>Line items</h3><span>South African Rand · ZAR</span></div><label>Reuse a previous item<select value="" onChange={e=>{if(!e.target.value)return;const item=JSON.parse(e.target.value);patch({lines:invoice.lines.length===1&&!invoice.lines[0].description?[item]:[...invoice.lines,item]});}} disabled={invoice.lines.length>=50}><option value="">Choose from previous documents</option>{Array.from(new Map([...data.invoices,...data.quotes].flatMap(i=>i.lines).filter(l=>l.description).map(l=>[l.description+'|'+l.rate,l])).values()).map((l,i)=><option key={i} value={JSON.stringify(l)}>{l.description} · {money(l.rate)}</option>)}</select></label>{invoice.lines.map((l,i)=><div className="studio-item" key={i}><label>Description<input maxLength={300} value={l.description} onChange={e=>patch({lines:invoice.lines.map((x,n)=>n===i?{...x,description:e.target.value}:x)})}/></label><label>Item details<textarea rows={2} maxLength={1800} value={l.detail||''} onChange={e=>patch({lines:invoice.lines.map((x,n)=>n===i?{...x,detail:e.target.value}:x)})}/></label><div className="sale-item-numbers"><label>Unit<input placeholder="e.g. hour" maxLength={45} value={l.unit||''} onChange={e=>patch({lines:invoice.lines.map((x,n)=>n===i?{...x,unit:e.target.value}:x)})}/></label>{(['quantity','rate'] as const).map(k=><label key={k}>{k==='quantity'?'Quantity':'Rate · ZAR'}<input type="number" min={k==='quantity'?0.01:0} max={k==='quantity'?100000:100000000} step="0.01" value={l[k]} onChange={e=>patch({lines:invoice.lines.map((x,n)=>n===i?{...x,[k]:Math.max(0,Number(e.target.value))}:x)})}/></label>)}</div><div className="item-actions"><b>{money(invoiceAmounts([l]).total)}</b><button aria-label="Move item up" disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={15}/></button><button aria-label="Move item down" disabled={i===invoice.lines.length-1} onClick={()=>move(i,1)}><ArrowDown size={15}/></button><button aria-label="Duplicate item" disabled={invoice.lines.length>=50} onClick={()=>patch({lines:[...invoice.lines,{...l}]})}><Copy size={15}/></button><button aria-label="Remove item" disabled={invoice.lines.length===1} onClick={()=>patch({lines:invoice.lines.filter((_,n)=>n!==i)})}><X size={15}/></button></div></div>)}<button className="btn" disabled={invoice.lines.length>=50} onClick={()=>patch({lines:[...invoice.lines,{description:'',quantity:1,rate:0}]})}><Plus size={16}/>Add item</button><div className="form-grid"><label>Discount %<input type="number" min="0" max="100" step="0.01" value={details.discount} onChange={e=>detail({discount:Number(e.target.value)})}/></label><label>Tax %<input type="number" min="0" max="100" step="0.01" value={details.taxRate} onChange={e=>detail({taxRate:Number(e.target.value)})}/></label></div><p className="muted">Tax defaults to 0%. Set the rate appropriate to your business. Amounts are rounded to cents per line.</p><div className="sale-running-total"><span>Total · ZAR</span><strong>{money(amounts.total)}</strong></div>
 <label>Banking details<textarea rows={3} maxLength={4000} value={details.bank} onChange={e=>detail({bank:e.target.value})}/></label><label>Notes<textarea rows={3} maxLength={2000} value={invoice.notes} onChange={e=>patch({notes:e.target.value})}/></label>
 </fieldset></div>:<div className="studio-preview print-target"><InvoicePaper invoice={invoice} receipt={receiptMode} documentLabel={isQuote?label.toUpperCase():undefined}/></div>}
 {tab==='Edit'&&!locked&&<div className="sale-print-preview print-target"><InvoicePaper invoice={invoice} documentLabel={isQuote?label.toUpperCase():undefined}/></div>}
 </div></div>;
}
