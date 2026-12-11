'use client';
import { Fragment,useId,useState,useEffect,useRef,type CSSProperties,type ReactNode } from 'react';
import { Plus,X,Copy,Download,ArrowUp,ArrowDown,Mail,Check } from 'lucide-react';
import { prepareBrandImage } from './brand-media';
import { WorkflowDraft } from './workflow-draft';
import {businessDocumentLogo,documentLayoutIds,documentLayouts,documentLogoPositions,documentTypefaces,documentTypeStacks,normalizedBusinessName,salesLineSections} from '../lib/document-layouts';
import { linkQuoteToLead } from '../lib/crm';
import { nextSalesNumber,draftSalesCopy,quoteAsInvoice,type Invoice,type SalesKind } from '../lib/sales-document';
import { money,lineSchema,type Workspace } from '../lib/workspace';
import { findJobForDocument } from '../lib/job-workflow';
import { invoiceDetailsSchema,invoiceAmounts,invoiceState,salesLineAmounts } from '../lib/business-suite';
import {displayDay} from '../lib/home-infographics';
type Contact=Workspace['contacts'][number];
type Line=Workspace['invoices'][number]['lines'][number];
const cleanLine:Line={description:'',quantity:1,rate:0};
type PaperControls = {
 title:ReactNode;number?:ReactNode;dates?:ReactNode;customer?:ReactNode;beforeItems?:ReactNode;
 items?:ReactNode[];groupRow?:(id:string,name:string)=>ReactNode;afterItems?:ReactNode;discount?:ReactNode;tax?:ReactNode;bank?:ReactNode;
 notes?:ReactNode;terms?:ReactNode;signature?:ReactNode;
};

function CustomerBlock({customer}:{customer?:Contact}){
 if(!customer)return <p>Choose a customer</p>;
 return <div className="sale-customer-summary">
  <h3>{customer.company||customer.name}</h3>
  {customer.company&&customer.name!==customer.company&&<p>{customer.name}</p>}
  {customer.address&&<p>{customer.address}</p>}
  {customer.email&&<p>{customer.email}</p>}
  {customer.phone&&<p>{customer.phone}</p>}
  {customer.vatNumber&&<p>VAT: {customer.vatNumber}</p>}
 </div>;
}

function WhatsAppIcon(){
 return <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
   <path d="M12.04 2a9.9 9.9 0 0 0-8.58 14.83L2 22l5.29-1.39A9.92 9.92 0 1 0 12.04 2Zm0 18.1a8.19 8.19 0 0 1-4.17-1.14l-.3-.17-3.13.82.84-3.05-.2-.31a8.23 8.23 0 1 1 6.96 3.85Zm4.54-6.16c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.17.25-.64.8-.79.96-.14.17-.28.19-.53.06-.25-.12-1.04-.38-1.97-1.22-.73-.66-1.22-1.47-1.37-1.72-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.44.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.55-.43l-.47-.01c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.74 2.66 4.21 3.73.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z"/>
 </svg>;
}

function FittedInvoice({invoice,documentLabel,receipt=false,profileUrl}:{invoice:Invoice;documentLabel?:string;receipt?:boolean;profileUrl?:string}){
 const container=useRef<HTMLDivElement>(null),paper=useRef<HTMLDivElement>(null);
 const [size,setSize]=useState({scale:1,height:1123});
 useEffect(()=>{const outer=container.current,inner=paper.current;if(!outer||!inner)return;const update=()=>{const scale=Math.min(1,outer.clientWidth/794);setSize({scale,height:inner.scrollHeight*scale})};const observer=new ResizeObserver(update);observer.observe(outer);observer.observe(inner);update();return()=>observer.disconnect()},[]);
 return <div className="invoice-fit" ref={container} style={{height:size.height}}><div ref={paper} className="invoice-fit-paper" style={{transform:`scale(${size.scale})`}}><InvoicePaper invoice={invoice} documentLabel={documentLabel} receipt={receipt} profileUrl={profileUrl}/></div></div>;
}

export function InvoicePaper({invoice,receipt=false,documentLabel,controls,profileUrl,editorForm=false}:{invoice:Invoice;receipt?:boolean;documentLabel?:string;controls?:PaperControls;profileUrl?:string;editorForm?:boolean}){
 const details=invoiceDetailsSchema.parse(invoice.details||{colour:invoice.brand.primary});
 const publicProfile=profileUrl||details.reviewUrl;
 const amounts=invoiceAmounts(invoice.lines,details);
 const proformaDeposit=documentLabel?.includes('PRO FORMA')&&details.depositPercent>0?Math.round(amounts.total*details.depositPercent)/100:0;
 const logo=businessDocumentLogo(invoice.brand);
 const sections=salesLineSections(invoice.lines,details.groups||[]);
 const pctDiscount=<p><span>Document discount ({details.discount}%)</span><b>−{money(amounts.documentDiscount)}</b></p>;
 const tax=<p><span>{invoice.brand.vatNumber?'VAT':'Tax'} ({details.taxRate}%)</span><b>{money(amounts.tax)}</b></p>;
 if(editorForm&&controls)return <section className="invoice-details-form" aria-label="Document details">
  <header><span className="eyebrow">DETAILS</span><h3>Who is this for?</h3><p>Choose a customer, add what you are selling, then review the design.</p></header>
  <div className="invoice-form-customer">{controls.customer??<CustomerBlock customer={invoice.customerSnapshot}/>}</div>
  <div className="invoice-form-dates">{controls.number??<p>Document {invoice.number}</p>}{controls.dates??<p>Issued {displayDay(details.issuedAt||invoice.createdAt)} · Due {invoice.dueDate?displayDay(invoice.dueDate):'on receipt'}</p>}</div>
  {controls.title}{controls.beforeItems}
  <section className="invoice-form-items"><h3>Items</h3><div className="sales-paper-table"><table><thead><tr><th>Item</th><th>Quantity</th><th>Rate</th><th>Discount</th><th>Total</th></tr></thead>{sections.filter(section=>section.items.length||section.id).map(section=><tbody key={section.id||'ungrouped'}>{section.id&&(controls.groupRow?.(section.id,section.name)??<tr><th colSpan={5}>{section.name}</th></tr>)}{section.items.map(({line,index})=><Fragment key={index}>{controls.items?.[index]??<tr className="sales-line-row"><td data-label="Item">{line.description}{line.detail&&<p>{line.detail}</p>}</td><td data-label="Quantity">{line.quantity} {line.unit}</td><td data-label="Rate">{money(line.rate)}</td><td data-label="Discount">{line.discountPercent||0}%</td><td data-label="Total">{money(salesLineAmounts(line).netCents/100)}</td></tr>}</Fragment>)}</tbody>)}</table></div>{controls.afterItems}</section>
  <details className="invoice-form-options"><summary>Tax, discounts and saved payment details</summary><div>{controls.discount}{controls.tax}{controls.bank}{controls.notes}{controls.terms}{controls.signature}</div></details>
  <div className="invoice-form-total"><span>Total · ZAR</span><strong>{money(amounts.total)}</strong></div>
 </section>;
 return <article className={'paper invoice-paper sales-paper invoice-'+details.template+(controls?' sales-paper-edit':'')} style={{'--client-colour':details.colour,fontFamily:documentTypeStacks[details.typeface||details.font]} as CSSProperties}>
  <header className={'sales-header logo-'+details.logoPosition}>
   <div>{logo&&<img src={logo} alt={invoice.brand.business+' logo'}/>}<h2>{invoice.brand.business}</h2><p>{invoice.brand.tagline}</p><small>{invoice.brand.email} {invoice.brand.phone}</small>{invoice.brand.address&&<small className="sales-seller-address">{invoice.brand.address}</small>}{(invoice.brand.registrationNumber||invoice.brand.vatNumber)&&<small className="sales-seller-ids">{invoice.brand.registrationNumber&&<>Reg. no. {invoice.brand.registrationNumber}</>}{invoice.brand.registrationNumber&&invoice.brand.vatNumber&&' · '}{invoice.brand.vatNumber&&<>VAT no. {invoice.brand.vatNumber}</>}</small>}</div>
   <div><b>{documentLabel||(receipt?'RECEIPT':details.voided?'VOID INVOICE':invoice.brand.vatNumber&&amounts.tax>0?'TAX INVOICE':'INVOICE')}</b>{controls?.number??<p>{invoice.number}</p>}{invoice.status==='draft'&&<small>DRAFT</small>}</div>
  </header>
  <div className="paper-parties">
   <div><small>{documentLabel?'PREPARED FOR':'BILL TO'}</small>{controls?.customer??<CustomerBlock customer={invoice.customerSnapshot}/>}</div>
   <div>{controls?.dates??<><small>ISSUED</small><b>{displayDay(details.issuedAt||invoice.createdAt)}</b><small>{documentLabel?'VALID UNTIL':'DUE'}</small><b>{invoice.dueDate?displayDay(invoice.dueDate):(documentLabel?'—':'On receipt')}</b>{details.reference&&<><small>REFERENCE</small><b>{details.reference}</b></>}</>}</div>
  </div>
  {controls?.title??<h3 className="sales-paper-title">{invoice.title||'Untitled document'}</h3>}
  {controls?.beforeItems}
  <div className="sales-paper-table"><table>
   <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Rate</th><th scope="col">Discount</th><th scope="col">Full price</th></tr></thead>
   {sections.filter(section=>section.items.length||section.id&&controls?.groupRow).map(section=><tbody key={section.id||'ungrouped'}>
    {section.id&&(controls?.groupRow?.(section.id,section.name)??<tr className="sales-group-heading"><th colSpan={5} scope="rowgroup">{section.name||'Item group'}</th></tr>)}
    {section.items.map(({line,index})=><Fragment key={index}>{controls?.items?.[index]??<tr className="sales-line-row">
     <td data-label="Item">{line.description||'Item description'}{line.detail&&<p className="paper-item-detail">{line.detail}</p>}</td>
     <td data-label="Quantity">{line.quantity}{line.unit&&<small className="paper-item-unit">{line.unit}</small>}</td>
     <td data-label="Rate">{money(line.rate)}</td><td data-label="Discount">{line.discountPercent?line.discountPercent+'%':'—'}</td><td data-label="Full price">{money(salesLineAmounts(line).netCents/100)}</td>
    </tr>}</Fragment>)}
    {section.id&&section.items.length>0&&<tr className="sales-group-total"><th scope="row" colSpan={4}>Group subtotal</th><td>{money(section.items.reduce((total,{line})=>total+salesLineAmounts(line).netCents,0)/100)}</td></tr>}
   </tbody>)}
  </table></div>
  {controls?.afterItems}
  <div className="invoice-totals">
   <p><span>Subtotal</span><b>{money(amounts.subtotal)}</b></p>
   {amounts.lineDiscount>0&&<p><span>Item discounts</span><b>−{money(amounts.lineDiscount)}</b></p>}
   {controls?.discount??(details.discount>0&&pctDiscount)}
   {controls?.tax??(details.taxRate>0&&tax)}
   <p className="grand"><span>Total · ZAR</span><strong>{money(amounts.total)}</strong></p>
   {proformaDeposit>0&&<><p><span>Deposit required ({details.depositPercent}%)</span><b>{money(proformaDeposit)}</b></p><p><span>Deposit recorded</span><b>{money(amounts.paid)}</b></p><p><span>Deposit still due</span><strong>{money(Math.max(0,proformaDeposit-amounts.paid))}</strong></p></>}
   {!documentLabel&&<><p><span>Payments recorded</span><b>{money(invoice.status==='paid'?amounts.total:amounts.paid)}</b></p><p><span>Balance due</span><strong>{money(invoice.status==='paid'?0:amounts.balance)}</strong></p></>}
  </div>
  {!receipt&&(controls?.bank??(details.bank&&<section><h4>Payment details</h4><p>{details.bank}</p></section>))}
  {receipt&&<section><h4>Payment received</h4><p>{(invoice.paidAt||details.payments[details.payments.length-1]?.date||invoice.createdAt).slice(0,10)} · {money(invoice.status==='paid'?amounts.total:amounts.paid)}</p>{details.payments.map(payment=><p key={payment.id}>{payment.date} · {money(payment.amount)} {payment.reference}</p>)}</section>}
  {controls?.notes??(invoice.notes&&<section><h4>Notes</h4><p>{invoice.notes}</p></section>)}
  {controls?.terms??(details.terms&&<section><h4>Terms and conditions</h4><p>{details.terms}</p></section>)}
  {controls?.signature??(details.signature?.name&&<section className="sale-signature"><h4>Signed by</h4>{details.signature.image&&<img src={details.signature.image} alt={'Signature of '+details.signature.name}/>}<b>{details.signature.name}</b>{details.signature.role&&<p>{details.signature.role}</p>}</section>)}
  <footer>{details.footer}{publicProfile&&<p className="invoice-review-callout"><a href={publicProfile}>View {invoice.brand.business} business profile ↗</a></p>}</footer>
 </article>;
}

export function InvoiceStudio({data,id,onSave,onClose,workspace,demo,readOnly=false,kind='invoice',proforma=false,initialTab='Edit',customerId='',jobId='',onAccept,onConvert,onReceipt}:{
 data:Workspace;id?:string;onSave:(w:Workspace)=>Promise<boolean>;onClose:()=>void;workspace:string;demo:boolean;
 customerId?:string;jobId?:string;readOnly?:boolean;kind?:SalesKind;proforma?:boolean;initialTab?:'Edit'|'Preview'|'Design'|'Share'|'Duplicate'|'Payments';onAccept?:(id:string)=>void;onConvert?:(id:string)=>void;onReceipt?:(id:string)=>void
}){
 const isQuote=kind==='quote', receiptMode=kind==='receipt';
 const [selectedJob,setSelectedJob]=useState('');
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
   const draft=initialTab==='Duplicate'?draftSalesCopy(source,nextSalesNumber(records,prefix)):source;
   if(draft.status==='draft'&&normalizedBusinessName(draft.brand.business)===normalizedBusinessName(data.brand.business)){
    const logo=businessDocumentLogo(draft.brand)||businessDocumentLogo(data.brand);
    return {...draft,brand:{...draft.brand,logo}};
   }
   return draft;
  }
  return newDraft(nextSalesNumber(records,prefix),customerId);
 });
 function newDraft(number:string,selectedCustomer=''):Invoice{
  const customer=data.contacts.find(item=>item.id===selectedCustomer);
  return {id:crypto.randomUUID(),jobId,quoteId:'',customerId:selectedCustomer,customerSnapshot:data.contacts.find(c=>c.id===selectedCustomer),number,title:'',
   lines:[{description:'',quantity:1,rate:0}],notes:customer?.documentNotes||data.salesNotes||'',status:'draft',createdAt:new Date().toISOString(),dueDate:'',paidAt:'',brand:{...data.brand,logo:businessDocumentLogo(data.brand)},
   details:invoiceDetailsSchema.parse({...data.invoiceTemplate,bank:data.businessDetails?.banking||data.invoiceTemplate?.bank||'',
    colour:data.invoiceTemplate?.colour||data.brand.primary,font:data.invoiceTemplate?.font||data.brand.font,reviewUrl:data.publicProfile.publishedUrl||'',
    terms:customer?.documentTerms||(isQuote?data.quotes.at(-1)?.details?.terms:data.invoiceTemplate?.terms)||data.invoiceTemplate?.terms||(isQuote?'This quotation is valid for 30 days unless stated otherwise.':'Payment is due on receipt unless otherwise agreed.'),payments:[],events:[],issuedAt:'',voided:false,groups:undefined})};
 }
 const [tab,setTab]=useState<string>(initialTab==='Duplicate'?'Edit':initialTab),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),
  [share,setShare]=useState(''),[payment,setPayment]=useState(()=>initialTab==='Payments'&&existing?String(invoiceAmounts(existing.lines,existing.details).balance):''),[reference,setReference]=useState('');
 const [itemGroup,setItemGroup]=useState('');
 const [contactMode,setContactMode]=useState<'add'|'edit'|null>(null);
 const [contactDraft,setContactDraft]=useState<Contact>({id:'',name:'',company:'',email:'',phone:''});
 const [focusedItem,setFocusedItem]=useState<number|null>(null);
 const [customerSearch,setCustomerSearch]=useState(''),[showTax,setShowTax]=useState(false),[showDiscount,setShowDiscount]=useState(false);
 const [showUnits,setShowUnits]=useState(()=>Boolean(existing?.lines.some(line=>line.unit&&line.unit!=='each')));
 const [signatureBusy,setSignatureBusy]=useState(false);
 const inputId=useId();
 const [pendingContact,setPendingContact]=useState<Contact|null>(null);
 const details=invoiceDetailsSchema.parse(invoice.details||{colour:invoice.brand.primary,...(isQuote?{terms:''}:{})});
 const amounts=invoiceAmounts(invoice.lines,details);
 const locked=invoice.status!=='draft'||readOnly||receiptMode;
 const groups=details.groups||[];
 const jobCustomer=data.jobs.find(item=>item.id===invoice.jobId)?.customerId;
 const currentQuote=data.quotes.find(q=>q.id===invoice.id);
 const titleEditable=!readOnly&&!receiptMode&&!details.voided;
 const documentLabel=isQuote?label.toUpperCase():undefined;
 const previousItems=Array.from(new Map(data.products.filter(item=>item.active&&item.useInDocuments!==false&&item.price<=100000000&&(!item.customerIds?.length||item.customerIds.includes(invoice.customerId)))
  .map(item=>[item.name.toLowerCase(),{description:item.name,detail:item.description,quantity:1,rate:item.price,unit:item.unit}] as [string,Line])
  .concat((data.salesItems||[]).map(item=>[item.description.toLowerCase(),item] as [string,Line]))
  .concat([...data.invoices,...data.quotes].filter(doc=>doc.id!==invoice.id&&!!invoice.customerId&&doc.customerId===invoice.customerId)
   .flatMap(doc=>doc.lines).filter(line=>line.description.trim()).map(line=>[line.description.toLowerCase(),line] as [string,Line]))).values());
 const salesDraftContext=JSON.stringify({kind:label,business:invoice.brand.business,customer:invoice.customerSnapshot?.company||invoice.customerSnapshot?.name,title:invoice.title,items:invoice.lines.slice(0,20).map(line=>({name:line.description,description:line.detail?.slice(0,250),quantity:line.quantity,unit:line.unit})),terms:details.terms.slice(0,1000),notes:invoice.notes.slice(0,1000)});
 const signature=details.signature||{name:'',role:'',image:''};
 const setSignature=(part:Partial<typeof signature>)=>detail({signature:{...signature,...part}});
 const setLine=(index:number,part:Partial<Line>)=>patch({lines:invoice.lines.map((line,i)=>i===index?{...line,...part}:line)});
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
 function selectCustomer(id:string){
  if(jobCustomer&&id!==jobCustomer){setMessage('This invoice is linked to the job’s customer.');return;}
  const customer=pendingContact?.id===id?pendingContact:data.contacts.find(c=>c.id===id);
  const prior=invoice.customerSnapshot;
  const terms=details.terms===prior?.documentTerms||!details.terms||details.terms===data.invoiceTemplate?.terms
    ?customer?.documentTerms||data.invoiceTemplate?.terms||'':details.terms;
  const notes=invoice.notes===prior?.documentNotes||!invoice.notes||invoice.notes===data.salesNotes?customer?.documentNotes||data.salesNotes||'':invoice.notes;
  patch({customerId:id,customerSnapshot:customer,notes,details:{...details,terms}});
 }
 const patch=(p:Partial<Invoice>)=>setInvoice(x=>({...x,...p}));
 const detail=(p:Partial<typeof details>)=>{const checked=invoiceDetailsSchema.safeParse({...details,...p});if(checked.success)patch({details:checked.data});else setMessage('Check the value. Discount and tax must be between 0 and 100%.');};
 async function persist(next=invoice,titleOnly=false){
  if(readOnly||receiptMode||busy||signatureBusy)return false;
  if(!next.number.trim()||next.lines.some(line=>!lineSchema.safeParse(line).success)){
   setMessage('Enter a document number and check the line-item values.');return false;
  }
  if(titleOnly&&!next.title.trim()){setMessage('Enter a document title.');return false;}
  if(!titleOnly&&next.status!=='draft'&&(!next.brand.business.trim()||!next.customerId||!next.title.trim()||next.lines.some(line=>!line.description.trim()))){
   setMessage('Add your business name, customer, document title and line-item names before issuing.');return false;
  }
  if(!titleOnly&&next.status!=='draft'&&groups.some(group=>!group.name.trim()&&next.lines.some(line=>line.groupId===group.id))){setMessage('Name every item group before issuing.');return false;}
  if(!titleOnly&&next.status!=='draft'&&signature.image&&!signature.name.trim()){setMessage('Enter the name of the person signing this document.');return false;}
  if(records.some(item=>item.id!==next.id&&item.number===next.number)){setMessage('This document number already exists. Choose another.');return false;}
  const newContact=pendingContact?.id===next.customerId&&pendingContact;
  const contactExists=data.contacts.some(c=>c.id===next.customerId);
  if(newContact&&!contactExists&&data.contacts.length>=500){setMessage('The workspace has reached its customer limit.');return false;}
  const contacts=newContact?(contactExists?data.contacts.map(c=>c.id===newContact.id?newContact:c):[...data.contacts,newContact]):data.contacts;
  const updated={...data,contacts};
  if(isQuote){
   const quote={...next,documentType:isProforma?'proforma' as const:'quotation' as const,sourceQuoteId:currentQuote?.sourceQuoteId,validUntil:next.dueDate,
    status:next.status==='draft'?'draft' as const:currentQuote?.status==='accepted'||currentQuote?.status==='declined'?currentQuote.status:'sent' as const};
   updated.quotes=currentQuote?data.quotes.map(q=>q.id===next.id?quote:q):[...data.quotes,quote];
   if(!isProforma&&next.customerId)try{updated.crmDeals=linkQuoteToLead(updated,next)}catch(error){setMessage(error instanceof Error?error.message:'Unable to link this quotation to Sales.');return false;}
  }else{
   updated.invoices=data.invoices.some(i=>i.id===next.id)?data.invoices.map(i=>i.id===next.id?next:i):[...data.invoices,next];
  }
   if(!titleOnly){
    // Invoice history remains available to this customer. Only an owner-approved
    // catalogue action can change a public, bookable or POS offering.
    const products=[...updated.products];
    for(const line of next.lines.filter(item=>item.description.trim())){
     const itemKey=line.description.trim().toLowerCase();
     const index=products.findIndex(item=>item.name.trim().toLowerCase()===itemKey&&item.customerIds?.includes(next.customerId));
     if(index>=0){
      const old=products[index];
      if(!old.publicVisible&&!old.bookable&&old.sellInPos===false)products[index]={...old,price:line.rate,description:(line.detail||old.description).slice(0,1000)};
     }else if(products.length<500&&!products.some(item=>item.name.trim().toLowerCase()===itemKey&&!item.customerIds?.length)){
      products.push({id:crypto.randomUUID(),name:line.description.trim().slice(0,160),kind:'service',sku:'',description:(line.detail||'').slice(0,1000),unit:line.unit?.slice(0,40)||'each',cost:0,price:line.rate,openingStock:0,reorderAt:0,supplierId:'',customerIds:next.customerId?[next.customerId]:[],active:true,bookable:false,publicVisible:false,sellInPos:false,useInDocuments:true,createdAt:new Date().toISOString()});
     }
    }
    updated.products=products;
    if(!isQuote){updated.invoiceTemplate=invoiceDetailsSchema.parse({...updated.invoiceTemplate,...next.details,bank:next.details?.bank||'',terms:next.details?.terms||'',payments:[],events:[],issuedAt:'',voided:false});updated.salesNotes=next.notes;}
   }
   if (next.status==='sent' && (isProforma || !isQuote) && (isQuote ? currentQuote?.status!=='sent' : existing?.status!=='sent' && existing?.status!=='paid')) {
   const ref={kind:isProforma?'proforma' as const:'invoice' as const,id:next.id};
   if (selectedJob) {
    if(!data.jobs.some(job=>job.id===selectedJob&&job.customerId===next.customerId)){setMessage('Select a job for the same customer.');return false;}
    updated.jobs=data.jobs.map(job=>{
     const linked=(job.documentIds||[]).filter(id=>id!==next.id);
     return job.id===selectedJob?{...job,documentIds:[...linked,next.id]}:{...job,documentIds:linked};
    });
    if (!isQuote) updated.invoices=updated.invoices.map(item=>item.id===next.id?{...item,jobId:selectedJob}:item);
   } else if (findJobForDocument(updated,ref).state==='ambiguous') {
    setMessage('Choose the existing job in Share before marking the document as sent.');setTab('Share');return false;
   }
  }
  setBusy(true);try{
   const ok=await onSave(updated);
   if(ok){setInvoice(next);setPendingContact(null);setMessage(label+' saved.');}
   else setMessage('The document was not saved. Review the workspace notification and try again.');
   return ok;
  }finally{setBusy(false);}
 }
 async function saveFromPage(action:'continue'|'new'|'draft'){
  if(contactMode){setMessage('Choose Use customer or Cancel before saving.');return;}
  if(!await persist())return;
  if(action==='draft'){onClose();return;}
  if(action==='continue'){setTab('Design');return;}
  setInvoice(newDraft(nextSalesNumber([...records,invoice],prefix)));
  setFocusedItem(null);setItemGroup('');setShare('');setTab('Edit');setMessage('Saved. Your next draft is ready.');
 }
 async function saveTitle(){
  const at=new Date().toISOString();
  const nextDetails=invoice.details?{...details,events:[...details.events,{at,message:'Document title updated'}].slice(-200)}:undefined;
  await persist({...invoice,title:invoice.title.trim(),details:nextDetails},true);
 }
 async function issue(){if(contactMode){setMessage('Choose Use customer or Cancel before issuing.');return;}const at=new Date().toISOString();await persist({...invoice,status:'sent',details:{...details,issuedAt:details.issuedAt||at,events:[...details.events,{at,message:label+' issued'}]}});}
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
 const currentSection=(index:number)=>salesLineSections(invoice.lines,groups).find(section=>section.items.some(item=>item.index===index));
 function adjacent(index:number,delta:number){
  const items=currentSection(index)?.items||[];
  return items[items.findIndex(item=>item.index===index)+delta]?.index;
 }
 function move(index:number,delta:number){
  const other=adjacent(index,delta);if(other===undefined)return;
  const lines=[...invoice.lines];[lines[index],lines[other]]=[lines[other],lines[index]];patch({lines});
 }
 function addItem(groupId=itemGroup){
  if(invoice.lines.length>=50)return;
  patch({lines:[...invoice.lines,{...cleanLine,groupId:groupId||undefined}]});
 }
 function addGroup(){
  if(groups.length>=20)return;
  const id=crypto.randomUUID();
  detail({groups:[...groups,{id,name:''}]});setItemGroup(id);
 }
 function removeGroup(id:string){
  patch({details:{...details,groups:groups.filter(group=>group.id!==id)},lines:invoice.lines.map(line=>line.groupId===id?{...line,groupId:undefined}:line)});
  if(itemGroup===id)setItemGroup('');
 }
 const stepTabs=receiptMode?['Edit','Share']:isQuote&&!isProforma?['Edit','Design','Terms','Share']:['Edit','Design','Terms','Share','Payments'];
 const stepIndex=Math.max(0,stepTabs.indexOf(tab));
 const [phonePreview,setPhonePreview]=useState(false);
 return <div className={'studio-backdrop sale-studio'+(tab==='Preview'?' sale-preview-popup':'')} role="dialog" aria-modal="true" aria-label={label+' studio'}>
 <header className="studio-toolbar"><div><small>SALES DOCUMENTS</small><h2>{label} <span className="badge">{isQuote?currentQuote?.status||invoice.status:invoiceState(invoice)}</span></h2></div>
 {tab!=='Preview'&&<nav className="studio-tabs b44-studio-steps" aria-label="Document steps">{stepTabs.map((t,index)=><button key={t} aria-pressed={tab===t} className={tab===t?'active':''} onClick={()=>setTab(t)}><span>{index+1}</span>{t==='Edit'?'Details':t==='Design'?'Choose design':t==='Share'?'Review & send':t}</button>)}</nav>}
 <div className="studio-actions">{tab=== ('Preview')&&<button className="btn" onClick={()=>setTab('Share')}>Share / resend</button>}<button className="btn" onClick={()=>window.print()}><Download size={16}/>Print / PDF</button><button className="icon-button" aria-label="Close document" onClick={onClose}><X/></button></div></header>
 {message&&<p role="status" className="suite-notice sale-notice">{message}</p>}
 <div className={'studio-layout '+(tab==='Edit'?'sale-edit-layout':'sale-settings-layout')+(tab==='Design'?' sale-design-layout':'')}>
 {tab!=='Edit'&&tab!=='Preview'&&<aside className="studio-editor sale-side"> {tab==='Design'&&<fieldset disabled={locked||busy}><h3>Make it yours.</h3><p>Your business brand is the starting point.</p><label>Document layout<select value={details.template} onChange={event=>{
 const id=event.target.value as typeof details.template;
 const layout=documentLayouts[id];
 detail({template:id,logoPosition:layout.logo,typeface:layout.typeface});
}}>{documentLayoutIds.map(id=><option key={id} value={id}>{documentLayouts[id].name}</option>)}</select></label>
<p className="muted">{documentLayouts[details.template].description}</p>
<details><summary>Browse layout gallery</summary><div className="sales-layout-gallery">{documentLayoutIds.map(id=>{const layout=documentLayouts[id];return <button type="button" key={id} aria-pressed={details.template===id} className={'btn '+(details.template===id?'primary':'')} onClick={()=>detail({template:id,logoPosition:layout.logo,typeface:layout.typeface})}><span className={'layout-swatch invoice-'+id} aria-hidden="true"><i/><i/><i/></span><strong>{layout.name}</strong><small>{layout.description}</small></button>})}</div></details>
<label>Accent colour<input type="color" value={details.colour} onChange={e=>detail({colour:e.target.value})}/></label>
<label>Typeface<select value={details.typeface||details.font} onChange={e=>detail({typeface:e.target.value as (typeof documentTypefaces)[number]})}>
 <option value="sans">Clean sans serif</option><option value="serif">Classic serif</option><option value="humanist">Humanist</option><option value="geometric">Geometric</option><option value="mono">Monospace</option>
</select></label>
<label>Logo position<select value={details.logoPosition} onChange={e=>detail({logoPosition:e.target.value as typeof details.logoPosition})}>
 {documentLogoPositions.map(position=><option key={position} value={position}>{position==='inline'?'Inline with business name':position[0].toUpperCase()+position.slice(1)}</option>)}
</select></label>
{businessDocumentLogo(data.brand)&&<button type="button" className="btn" onClick={()=>patch({brand:{...invoice.brand,logo:businessDocumentLogo(data.brand)}})}>Use current business logo</button>}
<label>Footer<input maxLength={200} value={details.footer} onChange={e=>detail({footer:e.target.value})}/></label><button className="btn" onClick={async()=>{if(await onSave({...data,salesNotes:invoice.notes,invoiceTemplate:{...details,payments:[],events:[],issuedAt:'',voided:false,groups:undefined}}))setMessage('Template saved for future invoices.');}}>Save as my default template</button></fieldset>}
 {tab==='Terms'&&<fieldset disabled={locked||busy}><label>Payment / bank details<textarea maxLength={4000} value={details.bank} onChange={e=>detail({bank:e.target.value})}/></label>{isProforma&&<label>Deposit required before work starts (%)<input type="number" min={currentQuote?.sourceQuoteId?1:0} max="100" step="1" value={details.depositPercent} onChange={e=>detail({depositPercent:Number(e.target.value)})}/><small>{currentQuote?.sourceQuoteId?'A deposit is required before the linked job begins.':'Set 0 if this pro forma does not need a deposit.'}</small></label>}<label>Terms & conditions<textarea rows={8} maxLength={4000} value={details.terms} onChange={e=>detail({terms:e.target.value})}/></label><label>Document notes<textarea maxLength={2000} value={invoice.notes} onChange={e=>patch({notes:e.target.value})}/></label></fieldset>}
 {tab==='Payments'&&<>{(invoice.status==='paid'||details.payments.length>0)&&<details className="panel related-tools"><summary>Payment receipt</summary><div className="print-target"><InvoicePaper invoice={invoice} receipt/></div><button type="button" className="btn" onClick={()=>window.print()}>Print or save receipt PDF</button></details>}<h3>{money(invoice.status==='paid'?0:amounts.balance)} outstanding</h3><p className="muted">Payments below are recorded manually, not verified by a bank.</p>{details.payments.map(p=><div className="payment-row" key={p.id}><b>{money(p.amount)}</b><span>{p.date} · {p.reference}</span></div>)}{invoice.status!=='draft'&&invoice.status!=='paid'&&!details.voided&&!readOnly&&<form onSubmit={async e=>{e.preventDefault();const amount=Number(payment);if(!Number.isFinite(amount)||amount<=0||amount>amounts.balance||Math.abs(amount*100-Math.round(amount*100))>1e-6){setMessage('Enter a payment greater than zero and no larger than the balance.');return;}const at=new Date().toISOString();const next={...invoice,status:amount===amounts.balance?'paid' as const:invoice.status,paidAt:amount===amounts.balance?at:'',details:{...details,payments:[...details.payments,{id:crypto.randomUUID(),amount,date:at.slice(0,10),reference}],events:[...details.events,{at,message:'Payment manually recorded: '+money(amount)}]}};if(await persist(next)){setPayment('');setReference('');}}}><button type="button" className="text-btn" onClick={()=>setPayment(String(amounts.balance))}>Use full balance</button><label>Payment amount<input required type="number" min="0.01" max={amounts.balance} step="0.01" value={payment} onChange={e=>setPayment(e.target.value)}/></label><label>Reference<input maxLength={200} value={reference} onChange={e=>setReference(e.target.value)}/></label><button className="btn primary" disabled={busy}>Record payment</button></form>}<h4>Activity</h4>{details.events.map((e,i)=><p className="muted" key={i}>{e.at.slice(0,10)} · {e.message}</p>)}</>}
 {tab==='Share'&&<><h3>Share {noun}</h3><label>Message preview<textarea readOnly rows={7} value={shareText(share||(demo?'[Demonstration link]':'[Create a secure link below]'))}/></label>{invoice.status==='draft'&&!readOnly&&<><p>Mark the document as sent to save and lock its details.</p>{(isProforma||!isQuote)&&<label>Existing job<select value={selectedJob} onChange={event=>setSelectedJob(event.target.value)}><option value="">Use the linked job or create one if needed</option>{data.jobs.filter(job=>job.customerId===invoice.customerId).map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select></label>}<button className="btn primary" disabled={busy} onClick={issue}>Mark as sent</button></>}<button className="btn" onClick={()=>window.print()}><Download size={16}/>Print / save as PDF</button><button className="btn" disabled={busy||readOnly} onClick={()=>handoff('email')}><Mail size={16}/>Prepare email</button><button className="btn" disabled={busy||readOnly} onClick={()=>handoff('whatsapp')}><WhatsAppIcon/>Share via WhatsApp</button><button className="btn" disabled={busy||readOnly} onClick={async()=>{const url=share||await makeLink();if(url)try{await navigator.clipboard.writeText(url);setMessage('Link copied.');}catch{setMessage('Copy the link below.');}}}>Copy secure link</button>{share&&<><input aria-label="Document sharing link" readOnly value={share}/><button className="btn" onClick={async()=>{const r=await fetch('/api/invoice-share?workspace='+encodeURIComponent(workspace),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceId:invoice.id,kind})});if(r.ok){setShare('');setMessage('Sharing links revoked.');}else setMessage('Unable to revoke. Please retry.');}}>Revoke sharing links</button></>}<p className="muted">Email and WhatsApp open for you to review and send. PDF files can be attached in your messaging app. Links expire after 7 days and follow this site’s access restrictions.</p>
 {!readOnly&&!receiptMode&&<button className="btn" onClick={()=>{setInvoice(draftSalesCopy(invoice,nextSalesNumber(records,prefix)));setShare('');setTab('Edit');setMessage('Duplicate prepared. Save it as a new '+noun+'.');}}><Copy size={16}/>Duplicate {noun}</button>}
 {!isQuote&&!receiptMode&&invoice.status!=='draft'&&invoice.status!=='paid'&&!details.voided&&!readOnly&&<button className="btn" disabled={busy} onClick={async()=>{if(confirm('Void this invoice? Its record and payments will be retained.'))await persist({...invoice,details:{...details,voided:true,events:[...details.events,{at:new Date().toISOString(),message:'Invoice voided'}]}});}}>Void invoice</button>}</>}
{tab==='Share'&&isQuote&&!readOnly&&currentQuote&&invoice.status!=='draft'&&<>
 {!isProforma&&currentQuote.status==='sent'&&onAccept&&<button className="btn" onClick={()=>onAccept(invoice.id)}>Accept &amp; prepare pro forma</button>}
 {(isProforma||currentQuote.status==='accepted')&&onConvert&&<button className="btn" onClick={()=>onConvert(invoice.id)}>{isProforma?'Convert to final invoice':'Open pro forma'}</button>}
 </>}
</aside>}
 {tab==='Edit'&&titleEditable?<div className={'studio-preview sale-live-paper invoice-compose '+(phonePreview?'show-invoice-preview':'show-invoice-form')}>
  <div className="invoice-compose-toggle" aria-label="Editor view"><button type="button" aria-pressed={!phonePreview} onClick={()=>setPhonePreview(false)}>Edit details</button><button type="button" aria-pressed={phonePreview} onClick={()=>setPhonePreview(true)}>A4 preview</button></div>
  <div className="invoice-compose-columns"><div className="invoice-compose-fields">
  <fieldset className="sale-edit-fields" disabled={busy}>
  <InvoicePaper editorForm invoice={invoice} profileUrl={data.publicProfile.publishedUrl} documentLabel={documentLabel} controls={{
   title:<div className="sale-title-field"><label>Document title<input maxLength={200} value={invoice.title} placeholder="e.g. Website design and development" onChange={event=>patch({title:event.target.value})}/></label>{locked&&<button type="button" className="btn" disabled={busy} onClick={saveTitle}>Save title</button>}</div>,
   ...(!locked?{
    number:<label className="sale-number-field">Document number<input maxLength={40} value={invoice.number} onChange={event=>patch({number:event.target.value})}/></label>,
    dates:<><label>Document date<input type="date" value={(details.issuedAt||invoice.createdAt).slice(0,10)} onChange={event=>detail({issuedAt:event.target.value})}/></label>
     <label>{isQuote?'Valid until':'Due date'}<input type="date" value={invoice.dueDate} onChange={event=>patch({dueDate:event.target.value})}/></label>
     <label>Customer or PO reference<input maxLength={200} value={details.reference} onChange={event=>detail({reference:event.target.value})}/></label></>,
    customer:<><label>Search customers<input type="search" value={customerSearch} placeholder="Name, company or email" onChange={event=>setCustomerSearch(event.target.value)}/></label><label>Customer<select value={invoice.customerId} disabled={Boolean(jobCustomer)} onChange={event=>selectCustomer(event.target.value)}>
     <option value="">Select customer</option>{data.contacts.filter(c=>c.id!==pendingContact?.id&&(c.id===invoice.customerId||[c.name,c.company,c.email].join(' ').toLowerCase().includes(customerSearch.toLowerCase()))).map(c=><option key={c.id} value={c.id}>{c.company||c.name}</option>)}{pendingContact&&<option value={pendingContact.id}>{pendingContact.company||pendingContact.name}</option>}
    </select></label>{invoice.customerSnapshot&&<CustomerBlock customer={invoice.customerSnapshot}/>}
    <div className="button-row">{!jobCustomer&&<button type="button" className="btn" onClick={()=>startContact('add')}><Plus size={15}/>Add customer</button>}{invoice.customerSnapshot&&<button type="button" className="text-btn" onClick={()=>startContact('edit')}>Edit customer</button>}</div>
    {contactMode&&<div className="sale-contact-editor">
     <label>Business name<input value={contactDraft.company} maxLength={160} onChange={event=>setContactDraft({...contactDraft,company:event.target.value})}/></label>
     <label>Contact name<input value={contactDraft.name} maxLength={120} onChange={event=>setContactDraft({...contactDraft,name:event.target.value})}/></label>
     <label>VAT number<input value={contactDraft.vatNumber||''} maxLength={40} onChange={event=>setContactDraft({...contactDraft,vatNumber:event.target.value})}/></label>
     <label>Address<textarea rows={3} maxLength={350} value={contactDraft.address||''} onChange={event=>setContactDraft({...contactDraft,address:event.target.value})}/></label>
     <label>Email<input type="email" value={contactDraft.email} maxLength={160} onChange={event=>setContactDraft({...contactDraft,email:event.target.value})}/></label>
     <label>Phone<input type="tel" value={contactDraft.phone} maxLength={60} onChange={event=>setContactDraft({...contactDraft,phone:event.target.value})}/></label>
     <div className="button-row"><button type="button" className="btn primary" onClick={applyContact}>Use customer</button><button type="button" className="btn" onClick={()=>setContactMode(null)}>Cancel</button></div>
    </div>}</>,
     beforeItems:<WorkflowDraft kind="salesDocument" readOnly={demo} context={salesDraftContext} onUse={suggestion=>{
       const suggested=(suggestion.items||'').split(/\r?\n/).map(text=>{const parts=text.replace(/^\s*(?:[-•*]|\d+[.)])\s*/,'').split('|').map(part=>part.trim());const description=(parts[0]||'').slice(0,300);const quantity=Number(parts[2]);const rate=Number(parts[4]);const vat=parts[5];return description?{...cleanLine,description,detail:(parts[1]||'').slice(0,1800),quantity:Number.isFinite(quantity)&&quantity>0?quantity:1,unit:(parts[3]||'each').slice(0,45),rate:Number.isFinite(rate)&&rate>=0?rate:0,taxTreatment:vat==='zero'||vat==='exempt'?vat:'inherit'}:null}).filter(line=>line!==null) as Line[];
      const current=invoice.lines.filter(line=>line.description.trim()||line.rate);
       patch({title:suggestion.title||invoice.title,notes:suggestion.notes||invoice.notes,lines:suggested.length?[...current,...suggested].slice(0,50):invoice.lines});
       setMessage('Draft items added with available descriptions, quantities and prices. Check every figure before issuing.');
    }}/>,
    items:invoice.lines.map((line,index)=>{
     const search=line.description.trim().toLowerCase();
     const options=focusedItem===index&&search.length>0?previousItems.filter(item=>item.description.toLowerCase().includes(search)&&(item.description.toLowerCase()!==search||!line.rate)).slice(0,5):[];
     return <tr key={index} className="sales-line-row">
      <td data-label="Item"><input aria-label={'Item '+(index+1)} autoComplete="off" maxLength={300} value={line.description} placeholder="Item name" onFocus={()=>setFocusedItem(index)} onBlur={event=>{const cell=event.currentTarget.closest('td');if(!cell?.contains(event.relatedTarget))setFocusedItem(null)}} onKeyDown={event=>{if(event.key==='Escape')setFocusedItem(null);if(event.key==='ArrowDown'&&options.length){event.preventDefault();document.getElementById(inputId+'-suggestion-'+index)?.focus()}}} onChange={event=>{setFocusedItem(index);setLine(index,{description:event.target.value})}}/>
       {options.length>0&&<ul className="sale-item-suggestions" aria-label="Previous items">{options.map((item,optionIndex)=><li key={item.description}><button type="button" id={optionIndex===0?inputId+'-suggestion-'+index:undefined} onClick={()=>{setLine(index,{...item,groupId:line.groupId});setFocusedItem(null)}}>{item.description} · {money(item.rate)}</button></li>)}</ul>}
       <textarea aria-label={'Item details '+(index+1)} rows={2} maxLength={1800} value={line.detail||''} placeholder="Optional item details" onChange={event=>setLine(index,{detail:event.target.value})}/>
       {groups.length>0&&<select aria-label={'Group for item '+(index+1)} value={groups.some(group=>group.id===line.groupId)?line.groupId:''} onChange={event=>setLine(index,{groupId:event.target.value||undefined})}><option value="">Ungrouped</option>{groups.map(group=><option key={group.id} value={group.id}>{group.name||'Untitled group'}</option>)}</select>}
       {showTax&&<label className="line-tax">VAT treatment<select aria-label={'VAT for item '+(index+1)} value={line.taxTreatment||'inherit'} onChange={event=>setLine(index,{taxTreatment:event.target.value as Line['taxTreatment']})}><option value="inherit">Document VAT rate</option><option value="zero">Zero-rated</option><option value="exempt">Exempt</option></select></label>}
       <div className="item-actions"><button type="button" disabled={busy||!line.description.trim()} onClick={async()=>{
        const items=data.salesItems||[],key=line.description.trim().toLowerCase();
        const existing=items.find(item=>item.description.toLowerCase()===key);
        const product=data.products.find(item=>item.name.trim().toLowerCase()===key&&!item.customerIds?.length);
        if(!existing&&items.length>=200){setMessage('Your sales catalogue has reached its 200-item limit.');return;}
        if(!product&&data.products.length>=500){setMessage('Your Products & Services catalogue is full.');return;}
        if((existing||product)&&!window.confirm('Update this approved catalogue item and its saved price for future documents?'))return;
        const item={...line,description:line.description.trim(),groupId:undefined,discountPercent:undefined,quantity:1};
        const products=product?data.products.map(value=>value.id===product.id?{...value,price:line.rate,description:(line.detail||value.description).slice(0,1000),unit:line.unit?.slice(0,40)||value.unit}:value):[...data.products,{id:crypto.randomUUID(),name:line.description.trim().slice(0,160),kind:'service' as const,sku:'',description:(line.detail||'').slice(0,1000),unit:line.unit?.slice(0,40)||'each',cost:0,price:line.rate,openingStock:0,reorderAt:0,supplierId:'',active:true,bookable:false,publicVisible:false,sellInPos:false,useInDocuments:true,createdAt:new Date().toISOString()}];
        if(await onSave({...data,products,salesItems:[...items.filter(existing=>existing.description.toLowerCase()!==key),item]}))setMessage('Approved item saved in My Business → Products & Services.');
       }}>Save item to catalogue</button>
        <button type="button" aria-label="Move item up" disabled={adjacent(index,-1)===undefined} onClick={()=>move(index,-1)}><ArrowUp size={15}/></button>
        <button type="button" aria-label="Move item down" disabled={adjacent(index,1)===undefined} onClick={()=>move(index,1)}><ArrowDown size={15}/></button>
        <button type="button" aria-label="Duplicate item" disabled={invoice.lines.length>=50} onClick={()=>patch({lines:[...invoice.lines,{...line}]})}><Copy size={15}/></button>
        <button type="button" aria-label="Remove item" disabled={invoice.lines.length===1} onClick={()=>patch({lines:invoice.lines.filter((_,i)=>i!==index)})}><X size={15}/></button>
       </div>
      </td>
      <td data-label="Quantity / units"><div className="sale-quantity-unit"><input aria-label={'Quantity '+(index+1)} type="number" min="0.01" max="100000" step="0.01" value={line.quantity||''} onChange={event=>setLine(index,{quantity:Math.max(0,Math.min(100000,Number(event.target.value)))})}/>
       {showUnits&&<input aria-label={'Unit '+(index+1)} value={line.unit||''} maxLength={45} placeholder="Unit" onChange={event=>setLine(index,{unit:event.target.value})}/>}</div></td>
      <td data-label="Rate"><input aria-label={'Rate in rand '+(index+1)} type="number" min="0" max="100000000" step="0.01" value={line.rate||''} placeholder="0.00" onChange={event=>setLine(index,{rate:Math.max(0,Math.min(100000000,Number(event.target.value)))})}/></td>
      <td data-label="Discount" hidden={!showDiscount}><input aria-label={'Discount percent '+(index+1)} type="number" min="0" max="100" step="0.01" value={line.discountPercent||''} placeholder="0%" onChange={event=>setLine(index,{discountPercent:Math.max(0,Math.min(100,Number(event.target.value)))})}/></td>
      <td data-label="Full price" className="sale-row-total">{money(salesLineAmounts(line).netCents/100)}</td>
     </tr>;
    }),
    groupRow:(id,name)=><tr className="sales-group-heading"><th scope="rowgroup" colSpan={5}><div className="sale-group-controls">
     <input aria-label="Group name" maxLength={120} value={name} placeholder="Group name" onChange={event=>detail({groups:groups.map(group=>group.id===id?{...group,name:event.target.value}:group)})}/>
     <button type="button" className="btn small" disabled={invoice.lines.length>=50} onClick={()=>addItem(id)}>Add item to group</button>
     <button type="button" className="icon-button" aria-label="Remove group and keep items" onClick={()=>removeGroup(id)}><X size={15}/></button>
    </div></th></tr>,
    afterItems:<div className="button-row sale-item-buttons">
     <button type="button" className="btn" disabled={invoice.lines.length>=50} onClick={()=>addItem()}><Plus size={16}/>Add item</button>

     <button type="button" className="btn" disabled={groups.length>=20} onClick={addGroup}><Plus size={16}/>Add group</button>
     {itemGroup&&<button type="button" className="text-btn" onClick={()=>setItemGroup('')}>Add next item without a group</button>}
    <div className="invoice-option-toggles"><label><input type="checkbox" checked={showUnits} onChange={event=>setShowUnits(event.target.checked)}/>Units</label><label><input type="checkbox" checked={showTax} onChange={event=>setShowTax(event.target.checked)}/>Item VAT options</label><label><input type="checkbox" checked={showDiscount} onChange={event=>setShowDiscount(event.target.checked)}/>Item discounts</label></div></div>,
    discount:<label>Document discount %<input type="number" min="0" max="100" step="0.01" value={details.discount||''} placeholder="0" onChange={event=>detail({discount:Number(event.target.value)})}/></label>,
    tax:<label>Tax %<input type="number" min="0" max="100" step="0.01" value={details.taxRate||''} placeholder="0" onChange={event=>detail({taxRate:Number(event.target.value)})}/></label>,
    bank:<label>Banking details<textarea rows={3} maxLength={4000} value={details.bank} onChange={event=>detail({bank:event.target.value})}/></label>,
    notes:<label>Notes<textarea rows={3} maxLength={2000} value={invoice.notes} onChange={event=>patch({notes:event.target.value})}/></label>,
    terms:<label>Terms and conditions<textarea rows={3} maxLength={4000} value={details.terms} onChange={event=>detail({terms:event.target.value})}/></label>,
    signature:<details className="sale-signature" open={signature.name||signature.image?true:undefined}>
     <summary>Add signature</summary>
     <label>Signer name<input maxLength={200} value={signature.name} onChange={event=>setSignature({name:event.target.value})}/></label>
     <label>Role or title<input maxLength={200} value={signature.role} onChange={event=>setSignature({role:event.target.value})}/></label>
     <label>Signature image (optional)<input aria-label="Upload signature image" type="file" accept="image/png,image/jpeg,image/webp" disabled={signatureBusy} onChange={async event=>{
      const file=event.target.files?.[0];if(!file)return;
      setSignatureBusy(true);try{const image=await prepareBrandImage(file,'logo');setInvoice(current=>({...current,details:{...invoiceDetailsSchema.parse(current.details),signature:{name:'',role:'',...current.details?.signature,image}}}));}
      catch(error){setMessage(error instanceof Error?error.message:'Unable to load the signature.');}finally{setSignatureBusy(false);}
     }}/></label>
     {signature.image&&<><img src={signature.image} alt="Signature preview"/><button type="button" className="text-btn" onClick={()=>setSignature({image:''})}>Remove image</button></>}
    </details>,
   }:{})
  }}/>
  </fieldset>
  {!locked&&<div className="sale-bottom-actions">
   <button type="button" className="btn" disabled={busy||signatureBusy} onClick={()=>saveFromPage('draft')}>Save as draft</button>
   <button type="button" className="btn" disabled={busy||signatureBusy} onClick={()=>saveFromPage('new')}>Save and create new</button>
   <button type="button" className="btn primary" disabled={busy||signatureBusy} onClick={()=>saveFromPage('continue')}><Check size={16}/>Save and continue</button>
  </div>}
  </div><aside className="invoice-compose-preview" aria-label="Live A4 document preview"><div><span className="eyebrow">LIVE PREVIEW · A4</span><p>Your saved business details and selected design.</p></div><FittedInvoice invoice={invoice} documentLabel={documentLabel}/></aside></div>
  <div className="sale-print-preview print-target"><InvoicePaper invoice={invoice} profileUrl={data.publicProfile.publishedUrl} documentLabel={documentLabel}/></div>
 </div>:<div className="studio-preview print-target"><FittedInvoice invoice={invoice} profileUrl={data.publicProfile.publishedUrl} receipt={receiptMode} documentLabel={documentLabel}/></div>}
 </div><footer className="b44-studio-footer"><span>Step {stepIndex+1} of {stepTabs.length} · {stepTabs[stepIndex]==='Edit'?'Details':stepTabs[stepIndex]}</span><div><button className="btn" type="button" disabled={stepIndex===0||busy} onClick={()=>setTab(stepTabs[stepIndex-1])}>Back</button><button className="btn lime" type="button" disabled={stepIndex===stepTabs.length-1||busy} onClick={async()=>{if(!locked&&['Edit','Design','Terms'].includes(tab)&&!await persist())return;setTab(stepTabs[stepIndex+1]);}}>Save & next</button></div></footer></div>;
}
