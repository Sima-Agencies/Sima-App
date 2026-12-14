'use client';
import {useState,useEffect,useRef} from 'react';
import {formatDate} from '../lib/format';
import {WorkspaceMetrics} from './workspace-metrics';
import {QuickLead} from './quick-lead';
import {invoiceAmounts,invoiceState} from '../lib/business-suite';
import {crmStages,crmPipelineStages,crmPipelineStage,crmStageLabel,newCrmDeal,crmDealSchema,crmSummary,crmFollowUp,type CrmDeal} from '../lib/crm';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {
 Users,
 Plus,
 Search,
 Phone,
 Mail,
 Calendar,
 FileText,
 BriefcaseBusiness,
 ReceiptText,
 ArrowUpRight,
 CheckCircle2,
 FolderOpen,
 Clock,
 MessageSquare
} from 'lucide-react';

export function CrmWorkspace({
 data,
 save,
 readOnly,
 onOpen,
 onCreateDocument,
 onAddCustomer,
 onEditCustomer,
 initialLayout='Pipeline'
}:{
 data:Workspace,
 save:(w:Workspace)=>Promise<boolean>,
 readOnly:boolean,
 onOpen:(view:string,tab?:string)=>void,
 onCreateDocument?:(kind:'quote'|'invoice',customerId:string)=>void,
 onAddCustomer?:()=>void,
 onEditCustomer?:(id:string)=>void,
 initialLayout?:'Pipeline'|'Contacts'
}){
 const [edit,setEdit]=useState<CrmDeal|null>(null);
 const [query,setQuery]=useState('');
 const [pipelineStage,setPipelineStage]=useState<string>(()=>{const requested=typeof window==='undefined'?'':new URLSearchParams(window.location.search).get('stage');return requested&&crmStages.includes(requested as typeof crmStages[number])?crmPipelineStage(requested as CrmDeal['stage']):crmStages[0]});
 const [layout,setLayout]=useState<'Pipeline'|'List'|'Contacts'|'Follow-ups'|'CustomerJourney'|'Add lead'>(initialLayout);
 const [selectedContactId,setSelectedContactId]=useState<string>('');
 const [showStatement,setShowStatement]=useState(false);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [limit,setLimit]=useState(20);
 const quickLead=useRef<HTMLDialogElement>(null);
 const [activity,setActivity]=useState('');
 const [activityKind,setActivityKind]=useState<CrmDeal['activities'][number]['kind']>('Note');

 const editorRef=useRef<HTMLElement>(null);
 useEffect(()=>{if(edit){editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'});editorRef.current?.querySelector('input')?.focus({preventScroll:true});}},[edit?.id]);
 const deals=data.crmDeals||[];
 const summary=crmSummary(deals);
 const visible=deals.filter(d=>(d.title+' '+d.source+' '+(data.contacts.find(c=>c.id===d.contactId)?.name||'')).toLowerCase().includes(query.toLowerCase()));

 async function persist(deal:CrmDeal){
  if(readOnly||busy)return;
  setBusy(true);
  try{
   const parsed=crmDealSchema.safeParse(deal);
   if(!parsed.success){setMessage('Please check lead details.');return;}
   const next=deals.some(d=>d.id===deal.id)?deals.map(d=>d.id===deal.id?parsed.data:d):[...deals,parsed.data];
   if(await save({...data,crmDeals:next})){
    setEdit(null);
    setMessage('CRM deal record saved successfully.');
   }else{
    setMessage('Unable to save changes. Please retry.');
   }
  }catch{
   setMessage('Unable to save changes. Please retry.');
  }finally{
   setBusy(false);
  }
 }

 const listed=visible.filter(d=>layout!=='Follow-ups'||(d.nextFollowUp&&!['Won','Lost'].includes(d.stage))).sort((a,b)=>(a.nextFollowUp||'9999').localeCompare(b.nextFollowUp||'9999'));

 // Selected contact details for complete customer journey view
 const selectedContact=data.contacts.find(c=>c.id===selectedContactId)||data.contacts[0];
 const contactDeals=selectedContact?deals.filter(d=>d.contactId===selectedContact.id):[];
 const contactQuotes=selectedContact?data.quotes.filter(q=>q.customerId===selectedContact.id):[];
 const contactProjects=selectedContact?data.jobs.filter(j=>j.customerId===selectedContact.id):[];
 const contactInvoices=selectedContact?data.invoices.filter(i=>i.customerId===selectedContact.id):[];

 return (
  <div className="crm-workspace" style={{display:'flex',flexDirection:'column',gap:'20px'}}>
   {/* Header Action Strip */}
   <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
    <div>
     <span className="eyebrow" style={{color:'#746791'}}>RELATIONSHIPS & SALES PIPELINE</span>
     <h2 style={{margin:'2px 0',fontSize:'24px',color:'#30283b'}}>Customers, Deals and Complete History</h2>
    </div>
    <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}><button className="btn primary" onClick={()=>setLayout('Add lead')}><Plus size={16}/>Add lead</button>
     <button
      className="btn primary"
      disabled={readOnly}
      onClick={()=>{
       setActivity('');
       setEdit(newCrmDeal());
      }}
      style={{display:'inline-flex',alignItems:'center',gap:'6px'}}
     >
      <Plus size={16}/> Advanced deal record
     </button>
     <button className="btn" onClick={()=>onOpen('create','Quotations')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <FileText size={15}/> Create quotation
     </button>
    </div>
   </div>

   <WorkspaceMetrics label="Sales summary" items={[
    {label:'Active leads',value:summary.open,description:'Open conversations in your pipeline',icon:Users,tone:'lilac'},
    {label:'Pipeline value',value:money(summary.pipeline),description:'Total value of open deals',icon:BriefcaseBusiness,tone:'peach'},
    {label:'Won value',value:money(summary.won),description:'Value of deals marked won',icon:ReceiptText,tone:'blue'},
    {label:'Win rate',value:summary.winRate===null?'—':summary.winRate+'%',description:'Won deals as a share of closed deals',icon:CheckCircle2,tone:'sage'}
   ]}/>
   {layout==='Add lead'&&<QuickLead data={data} save={save} readOnly={readOnly} onOpen={onOpen}/>}

   {/* Layout Selector and Search */}
   <div className="crm-browser-controls">
    <div className="crm-segments" aria-label="Sales records">
     {(['Pipeline','List','Contacts','CustomerJourney','Follow-ups'] as const).map(v=>(
      <button
       key={v}
       className={layout===v?'active':''}
       aria-pressed={layout===v}
       onClick={()=>{
        setLayout(v);
        if(v==='CustomerJourney'&&!selectedContactId&&data.contacts.length){
         setSelectedContactId(data.contacts[0].id);
        }
       }}
      >
       {v==='CustomerJourney'?'Journey':v}
      </button>
     ))}
    </div>

    <label className="search" style={{margin:0,minWidth:0}}>
     <Search size={16}/>
     <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search leads, contacts, deals…"/>
    </label>
   </div>

   {message&&<div className="toast" role="status"><CheckCircle2 size={16}/>{message}</div>}

   {/* 10. CONNECTED WORKFLOW VIEW: Customer Journey & Activity History */}
   {layout==='CustomerJourney'&&(
    <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'12px',marginBottom:'18px'}}>
      <div>
       <span className="eyebrow" style={{color:'#746791'}}>CONNECTED WORKFLOW</span>
       <h3 style={{fontSize:'20px',color:'#30283b',margin:'2px 0'}}>
        Enquiry → Customer → Quotation → Project → Invoice → Payment → Deliverables
       </h3>
       <p style={{fontSize:'13px',color:'#6b7280',margin:0}}>
        Track every customer relationship across all business stages from one place.
       </p>
      </div>

      {data.contacts.length>0&&(
       <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
        <span style={{fontSize:'13px',fontWeight:600,color:'#30283b'}}>Select Customer:</span>
        <select
         value={selectedContact?.id||''}
         onChange={e=>setSelectedContactId(e.target.value)}
         style={{fontSize:'13px',padding:'6px 12px',borderRadius:'8px',border:'1px solid #dcd3eb'}}
        >
         {data.contacts.map(c=><option key={c.id} value={c.id}>{c.name} ({c.company||'Individual'})</option>)}
        </select>
       </div>
      )}
     </div>

     {selectedContact?(
      <div style={{display:'flex',flexDirection:'column',gap:'20px'}}>
       {/* Customer Snapshot Card */}
       <div style={{padding:'16px 20px',borderRadius:'12px',background:'#faf9fc',border:'1px solid #ede7f5',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'14px'}}>
        <div>
         <h4 style={{fontSize:'17px',color:'#30283b',margin:'0 0 4px 0'}}>{selectedContact.name}</h4>
         <p style={{fontSize:'13px',color:'#525251',margin:0}}>
          <b>{selectedContact.company}</b> · {selectedContact.email||'No email'} · {selectedContact.phone||'No phone'}
         </p>
        </div>
        <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
         <button className="btn small" onClick={()=>setShowStatement(value=>!value)}>{showStatement?'Hide statement':'View statement'}</button>
         {onEditCustomer&&<button className="btn small" onClick={()=>onEditCustomer(selectedContact.id)}>Edit client</button>}
         <button className="btn small" onClick={()=>onCreateDocument?onCreateDocument('quote',selectedContact.id):onOpen('create','Quotations')}>+ New Quote for Client</button>
         <button className="btn small" onClick={()=>onCreateDocument?onCreateDocument('invoice',selectedContact.id):onOpen('create','Invoices')}>+ New Invoice for Client</button>
        </div>
       </div>

       {showStatement&&<section className="panel customer-statement"><div className="section-heading"><div><span className="eyebrow">CUSTOMER STATEMENT</span><h4>{selectedContact.company||selectedContact.name}</h4><p>Issued invoices and recorded payments in this workspace.</p></div><button className="btn small" onClick={()=>{const rows=[['Invoice','Date','Total ZAR','Paid ZAR','Balance ZAR'],...contactInvoices.filter(i=>i.status!=='draft'&&!i.details?.voided).map(i=>{const amounts=invoiceAmounts(i.lines,i.details);return [i.number,i.createdAt.slice(0,10),String(amounts.total),String(i.status==='paid'&&!i.details?.payments?.length?amounts.total:amounts.paid),String(i.status==='paid'?0:amounts.balance)]})];const csv=rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='customer-statement-'+selectedContact.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}>Download statement</button></div><div className="table-scroll"><table><thead><tr><th>Invoice</th><th>Issued</th><th>Total</th><th>Paid</th><th>Outstanding</th></tr></thead><tbody>{contactInvoices.filter(i=>i.status!=='draft'&&!i.details?.voided).map(i=>{const amounts=invoiceAmounts(i.lines,i.details);return <tr key={i.id}><td>{i.number}</td><td>{i.createdAt.slice(0,10)}</td><td>{money(amounts.total)}</td><td>{money(i.status==='paid'&&!i.details?.payments?.length?amounts.total:amounts.paid)}</td><td>{money(i.status==='paid'?0:amounts.balance)}</td></tr>})}</tbody></table></div>{!contactInvoices.some(i=>i.status!=='draft'&&!i.details?.voided)&&<p>No issued invoices for this customer yet.</p>}</section>}

       {/* Step-by-step connected journey cards */}
       <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(280px, 1fr))',gap:'16px'}}>
        {/* 1. Deals / Enquiries */}
        <div className="panel" style={{padding:'16px',borderRadius:'12px',border:'1px solid #e5e7eb'}}>
         <span style={{fontSize:'11px',textTransform:'uppercase',fontWeight:700,color:'#746791'}}>1. CRM Deals & Enquiries</span>
         <div style={{marginTop:'10px',display:'flex',flexDirection:'column',gap:'8px'}}>
          {contactDeals.map(d=>(
           <div key={d.id} style={{padding:'8px 10px',background:'#f9fafb',borderRadius:'6px',fontSize:'12px'}}>
            <b style={{color:'#30283b'}}>{d.title}</b>
            <div style={{display:'flex',justifyContent:'space-between',marginTop:'4px',color:'#6b7280'}}>
             <span>Stage: {crmStageLabel(d.stage)}</span>
             <strong>{money(d.value)}</strong>
            </div>
           </div>
          ))}
          {!contactDeals.length&&<span style={{fontSize:'12px',color:'#888'}}>No CRM deals linked.</span>}
         </div>
        </div>

        {/* 2. Quotations */}
        <div className="panel" style={{padding:'16px',borderRadius:'12px',border:'1px solid #e5e7eb'}}>
         <span style={{fontSize:'11px',textTransform:'uppercase',fontWeight:700,color:'#7e22ce'}}>2. Quotations</span>
         <div style={{marginTop:'10px',display:'flex',flexDirection:'column',gap:'8px'}}>
          {contactQuotes.map(q=>(
           <div key={q.id} style={{padding:'8px 10px',background:'#f9fafb',borderRadius:'6px',fontSize:'12px'}}>
            <b style={{color:'#30283b'}}>{q.title} ({q.number})</b>
            <div style={{display:'flex',justifyContent:'space-between',marginTop:'4px',color:'#6b7280'}}>
             <span style={{textTransform:'capitalize'}}>Status: {q.status}</span>
             <strong>{money(q.lines.reduce((s,l)=>s+(l.quantity*l.rate),0))}</strong>
            </div>
           </div>
          ))}
          {!contactQuotes.length&&<span style={{fontSize:'12px',color:'#888'}}>No quotations issued.</span>}
         </div>
        </div>

        {/* 3. Projects & Milestones */}
        <div className="panel" style={{padding:'16px',borderRadius:'12px',border:'1px solid #e5e7eb'}}>
         <span style={{fontSize:'11px',textTransform:'uppercase',fontWeight:700,color:'#1d4ed8'}}>3. Delivery Projects</span>
         <div style={{marginTop:'10px',display:'flex',flexDirection:'column',gap:'8px'}}>
          {contactProjects.map(j=>(
           <div key={j.id} style={{padding:'8px 10px',background:'#f9fafb',borderRadius:'6px',fontSize:'12px'}}>
            <b style={{color:'#30283b'}}>{j.title}</b>
            <div style={{display:'flex',justifyContent:'space-between',marginTop:'4px',color:'#6b7280'}}>
             <span>{j.tasks.filter(t=>t.done).length}/{j.tasks.length} tasks</span>
             <span style={{textTransform:'capitalize'}}>{j.status}</span>
            </div>
           </div>
          ))}
          {!contactProjects.length&&<span style={{fontSize:'12px',color:'#888'}}>No projects linked.</span>}
         </div>
        </div>

        {/* 4. Invoices & Payments */}
        <div className="panel" style={{padding:'16px',borderRadius:'12px',border:'1px solid #e5e7eb'}}>
         <span style={{fontSize:'11px',textTransform:'uppercase',fontWeight:700,color:'#15803d'}}>4. Invoices & Payments</span>
         <div style={{marginTop:'10px',display:'flex',flexDirection:'column',gap:'8px'}}>
          {contactInvoices.map(i=>(
           <div key={i.id} style={{padding:'8px 10px',background:'#f9fafb',borderRadius:'6px',fontSize:'12px'}}>
            <b style={{color:'#30283b'}}>{i.title} ({i.number})</b>
            <div style={{display:'flex',justifyContent:'space-between',marginTop:'4px',color:'#6b7280'}}>
             <span style={{color:i.status==='paid'?'#15803d':'#c2410c',fontWeight:600,textTransform:'capitalize'}}>{invoiceState(i)}</span>
             <strong>{money(invoiceAmounts(i.lines,i.details).total)}</strong>
            </div>
            <small>Outstanding: {money(i.status==='paid'||i.details?.voided?0:invoiceAmounts(i.lines,i.details).balance)}</small>
           </div>
          ))}
          {!contactInvoices.length&&<span style={{fontSize:'12px',color:'#888'}}>No invoices recorded.</span>}
         </div>
        </div>
       </div>
       <div className="panel" style={{padding:'16px'}}>
        <h4>Deliverables</h4>
        {contactProjects.flatMap(j=>j.deliverables.map(d=><div className="activity-row" key={j.id+d.id}><span><b>{d.title}</b><small>{j.title} · {d.approved?'Approved':'Awaiting approval'}</small></span>{/^https?:\/\//i.test(d.url)&&<a className="btn small" href={d.url} target="_blank" rel="noopener noreferrer">Open deliverable ↗</a>}</div>))}
        {!contactProjects.some(j=>j.deliverables.length)&&<p>No deliverables linked to this customer&apos;s projects yet.</p>}
       </div>
       <div className="panel" style={{padding:'16px'}}>
        <h4>Relationship activity</h4>
        {contactDeals.flatMap(d=>d.activities.map(a=>({...a,dealTitle:d.title,dealId:d.id}))).sort((a,b)=>b.at.localeCompare(a.at)).map(a=><div className="activity-row" key={a.dealId+a.id}><span><b>{a.kind} · {a.dealTitle}</b><small>{a.at.slice(0,10)}</small><p>{a.body}</p></span></div>)}
        {!contactDeals.some(d=>d.activities.length)&&<p>No calls, meetings or notes recorded yet.</p>}
       </div>
      </div>
     ):(
      <div className="quiet-empty" style={{padding:'30px',textAlign:'center'}}>
       <Users size={32} style={{color:'#746791',margin:'0 auto 8px auto'}}/>
       <p style={{margin:0}}>Add your first customer to explore the complete connected lifecycle.</p>
       <button className="btn primary" onClick={()=>onOpen('create','Customers')} style={{marginTop:'10px'}}>
        + Add customer
       </button>
      </div>
     )}
    </section>
   )}

   {/* Contacts View */}
   {layout==='Contacts'&&(
    <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'14px'}}>
      <div>
       <h3>Saved Customer Contacts</h3>
       <p style={{margin:0,fontSize:'13px',color:'#6b7280'}}>Shared across quotes, invoices, and delivery projects.</p>
      </div>
      <button className="btn primary" onClick={()=>onAddCustomer?onAddCustomer():onOpen('create','Customers')}>
       <Plus size={15}/> Manage & add contacts
      </button>
     </div>

     <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
      {data.contacts.filter(c=>(c.name+c.company+c.email).toLowerCase().includes(query.toLowerCase())).map(c=>(
       <div key={c.id} className="activity-row crm-list-card">
        <span>
         <b>{c.name} · {c.company}</b>
         <small>{c.email||'No email'} · {c.phone||'No phone'}</small>
        </span>
        <div style={{display:'flex',gap:'8px'}}>
         <button
          className="btn small"
          disabled={readOnly}
          onClick={()=>setEdit(newCrmDeal(c.id,'Deal for '+c.name))}
         >
          Create deal
         </button>
         <button
          className="btn small"
          onClick={()=>{
           setSelectedContactId(c.id);
           setLayout('CustomerJourney');
          }}
         >
          View history ↗
         </button>
         {onEditCustomer&&<button className="btn small" disabled={readOnly} onClick={()=>onEditCustomer(c.id)}>Edit</button>}
        </div>
       </div>
      ))}
      {!data.contacts.length&&(
       <div style={{padding:'24px',textAlign:'center',color:'#888'}}>No contacts saved yet.</div>
      )}
     </div>
    </section>
   )}

   {/* Pipeline Kanban View */}
   {layout==='Pipeline'&&<div className="crm-stage-chips" aria-label="Pipeline stages">
    {crmPipelineStages.map(stage=>{
     const matches=visible.filter(deal=>crmPipelineStage(deal.stage)===stage.key);
     return <button className="btn" type="button" key={stage.key} aria-pressed={pipelineStage===stage.key} onClick={()=>setPipelineStage(stage.key)}>
      {stage.label} <b>{matches.length}</b><small>{money(matches.reduce((total,deal)=>total+deal.value,0))}</small>
     </button>;
    })}
    <button type="button" className="btn crm-all-stages" aria-pressed={pipelineStage==='All stages'} onClick={()=>setPipelineStage('All stages')}>All stages</button>
   </div>}
   {layout==='Pipeline'&&(
    <div className="crm-pipeline" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))',gap:'14px'}}>
     {crmPipelineStages.filter(stage=>pipelineStage==='All stages'||stage.key===pipelineStage).map(({key:stage,label})=>(
      <section key={stage} style={{background:'#faf9fc',borderRadius:'12px',border:'1px solid #eae5f1',padding:'14px'}}>
       <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px',paddingBottom:'8px',borderBottom:'2px solid #ede7f5'}}>
        <h3 style={{fontSize:'14px',margin:0,fontWeight:700,color:'#30283b'}}>{label}</h3>
        <span style={{fontSize:'11px',fontWeight:700,padding:'2px 8px',borderRadius:'10px',background:'#ede7f5',color:'#746791'}}>
         {visible.filter(d=>crmPipelineStage(d.stage)===stage).length}
        </span>
       </div>

       <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
        {visible.filter(d=>crmPipelineStage(d.stage)===stage).map(d=>(
         <button
          className="panel crm-card"
          key={d.id}
          onClick={()=>{setActivity('');setEdit(structuredClone(d));}}
          style={{padding:'12px',borderRadius:'10px',border:'1px solid #e5e7eb',background:'#fff',textAlign:'left',cursor:'pointer'}}
         >
          <b style={{fontSize:'14px',color:'#30283b',display:'block'}}>{d.title}</b>
          <span style={{fontSize:'12px',color:'#525251',display:'block',marginTop:'2px'}}>
           {data.contacts.find(c=>c.id===d.contactId)?.name||'Contact not linked'}
          </span>
          <strong style={{fontSize:'14px',color:'#15803d',display:'block',marginTop:'6px'}}>{money(d.value)}</strong>
          {d.nextFollowUp&&(
           <small style={{display:'block',color:'#c2410c',fontSize:'11px',marginTop:'4px'}}>
            <Clock size={11} style={{verticalAlign:'middle',marginRight:'3px'}}/>
            Follow up: {formatDate(d.nextFollowUp)}
           </small>
          )}
         </button>
        ))}

        {!visible.filter(d=>crmPipelineStage(d.stage)===stage).length&&(
         <div style={{padding:'20px 10px',textAlign:'center',color:'#9ca3af',fontSize:'12px',border:'1px dashed #e5e7eb',borderRadius:'8px'}}>
          No deals in {label}
         </div>
        )}
       </div>
      </section>
     ))}
    </div>
   )}

   {/* List / Follow-ups Views */}
   {['List','Follow-ups'].includes(layout)&&(
    <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff'}}>
     <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
      {listed.slice(0,limit).map(d=>(
        <div key={d.id} className="activity-row crm-list-card">
         <div>
          <b style={{fontSize:'14px',color:'#30283b'}}>{d.title}</b>
          <small style={{display:'block',color:'#6b7280',marginTop:'2px'}}>
           {data.contacts.find(c=>c.id===d.contactId)?.name||'No contact'} · Stage: {crmStageLabel(d.stage)} · {money(d.value)}
           {d.nextFollowUp&&` · Follow-up: ${formatDate(d.nextFollowUp)}`}
          </small>
         </div>
         <button className="btn small" onClick={()=>{setActivity('');setEdit(structuredClone(d));}}>Open record ↗</button>
        </div>
       ))}
      {listed.length>limit&&<button type="button" className="btn" onClick={()=>setLimit(limit+20)}>Show more leads</button>}
      {!listed.length&&(
       <div style={{padding:'24px',textAlign:'center',color:'#888'}}>{layout==='Follow-ups'?'No open deals with scheduled follow-ups.':'No matching CRM records found.'}</div>
      )}
     </div>
    </section>
   )}

   {!readOnly&&<><button type="button" className="btn lime crm-floating-add" onClick={()=>quickLead.current?.showModal()}><Plus size={18}/>Add lead</button>
    <dialog ref={quickLead} className="work-gantt-detail crm-lead-sheet" aria-label="Add lead">
     <div className="button-row"><button type="button" className="btn" onClick={()=>quickLead.current?.close()}>Close</button>
      <button type="button" className="btn" onClick={()=>{quickLead.current?.close();onOpen('intake')}}>Paste a message</button></div>
     <QuickLead data={data} save={save} readOnly={readOnly} onOpen={onOpen} manual onSaved={()=>{quickLead.current?.close();setMessage('Lead saved.');setLayout('Pipeline');setPipelineStage('New lead')}}/>
    </dialog></>}
   {/* Edit/Create Deal Modal Panel */}
   {edit&&(
    <section ref={editorRef} aria-label="Deal editor" className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'2px solid #746791'}}>
     <h2 style={{fontSize:'20px',color:'#30283b',marginTop:0}}>{edit.title||'New Lead / Deal'}</h2>
     <form onSubmit={e=>{e.preventDefault();persist(edit);}}>
      <fieldset disabled={readOnly||busy} style={{border:'none',padding:0,margin:0}}>
       <div className="form-grid">
        <label className="field">
         <span>Lead / Deal Title</span>
         <input required maxLength={200} value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/>
        </label>
        <label className="field">
         <span>Linked Customer</span>
         <select value={edit.contactId} onChange={e=>setEdit({...edit,contactId:e.target.value})}>
          <option value="">Not linked</option>
          {data.contacts.map(c=><option key={c.id} value={c.id}>{c.name} ({c.company})</option>)}
         </select>
        </label>
        <label className="field">
         <span>Pipeline Stage</span>
         <select
          value={edit.stage}
          onChange={e=>{
           const stage=e.target.value as CrmDeal['stage'];
           setEdit({
            ...edit,
            stage,
            activities:[...edit.activities,{id:crypto.randomUUID(),kind:'Stage change',body:edit.stage+' → '+stage,at:new Date().toISOString()}]
           });
          }}
         >
          {crmStages.map(s=><option key={s} value={s}>{s}</option>)}
         </select>
        </label>
        <label className="field">
         <span>Potential Value (ZAR)</span>
         <input type="number" min="0" max="1000000000000" step="0.01" value={edit.value} onChange={e=>setEdit({...edit,value:Number(e.target.value)})}/>
        </label>
        <label className="field">
         <span>Lead Source / Referral</span>
         <input maxLength={200} value={edit.source} onChange={e=>setEdit({...edit,source:e.target.value})}/>
        </label>
        <label className="field">
         <span>Next Follow-up Date</span>
         <input type="date" value={edit.nextFollowUp} onChange={e=>setEdit({...edit,nextFollowUp:e.target.value})}/>
        </label>
        <label className="field">
         <span>Linked Project</span>
         <select value={edit.projectId} onChange={e=>setEdit({...edit,projectId:e.target.value})}>
          <option value="">Not linked</option>
          {data.jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}
         </select>
        </label>
        <label className="field">
         <span>Linked Quotation</span>
         <select value={edit.quoteId} onChange={e=>setEdit({...edit,quoteId:e.target.value})}>
          <option value="">Not linked</option>
          {data.quotes.map(q=><option key={q.id} value={q.id}>{q.number} · {q.title}</option>)}
         </select>
        </label>
        <label className="field wide">
         <span>Relationship Notes</span>
         <textarea maxLength={4000} value={edit.notes} onChange={e=>setEdit({...edit,notes:e.target.value})}/>
        </label>
       </div>

       <div style={{display:'flex',gap:'10px',marginTop:'18px',flexWrap:'wrap'}}>
        <button className="btn primary" type="submit">Save Deal</button>
        {deals.some(d=>d.id===edit.id)&&(
         <button
          className="btn"
          type="button"
          disabled={readOnly||busy}
          onClick={async()=>{
           setBusy(true);
           try{
            setMessage(await save(crmFollowUp(data,deals.find(d=>d.id===edit.id)!))?'Follow-up task created in Tasks.':'Unable to create task.');
           }catch(e){
            setMessage(e instanceof Error?e.message:'Unable to create task.');
           }finally{setBusy(false);}
          }}
         >
          Create linked follow-up task
         </button>
        )}
        <button className="btn" type="button" onClick={()=>setEdit(null)}>Close</button>
       </div>

       {/* Log an activity */}
       <div style={{marginTop:'20px',paddingTop:'16px',borderTop:'1px dashed #e2dceb'}}>
        <h4 style={{fontSize:'14px',color:'#30283b',margin:'0 0 10px 0'}}>Log Activity (Note, Call, Email, Meeting)</h4>
        <div style={{display:'flex',gap:'8px',marginBottom:'8px'}}>
         <select value={activityKind} onChange={e=>setActivityKind(e.target.value as typeof activityKind)} style={{fontSize:'13px'}}>
          {['Note','Call','Email','Meeting'].map(k=><option key={k} value={k}>{k}</option>)}
         </select>
         <input
          value={activity}
          maxLength={2000}
          onChange={e=>setActivity(e.target.value)}
          placeholder="Details of call, email or discussion…"
          style={{flex:1,fontSize:'13px'}}
         />
         <button
          className="btn small"
          type="button"
          disabled={!activity.trim()||edit.activities.length>=200}
          onClick={()=>{
           setEdit({
            ...edit,
            activities:[...edit.activities,{id:crypto.randomUUID(),kind:activityKind,body:activity.trim(),at:new Date().toISOString()}]
           });
           setActivity('');
          }}
         >
          Add note
         </button>
        </div>
       </div>
      </fieldset>
     </form>

     {readOnly&&<button className="btn" onClick={()=>setEdit(null)}>Close record</button>}
     {/* Activities history list */}
     <div style={{marginTop:'16px',display:'flex',flexDirection:'column',gap:'6px'}}>
      {edit.activities.slice().reverse().map(a=>(
       <div key={a.id} className="activity-row" style={{padding:'8px 12px',borderRadius:'8px',background:'#faf9fc'}}>
        <span>
         <b style={{fontSize:'12px',color:'#746791'}}>{a.kind}</b>
         <small style={{display:'inline-block',marginLeft:'8px',color:'#888'}}>{a.at.slice(0,10)}</small>
         <p style={{margin:'4px 0 0 0',fontSize:'13px',color:'#30283b'}}>{a.body}</p>
        </span>
       </div>
      ))}
     </div>
    </section>
   )}
  </div>
 );
}
