'use client';
import {afterMount} from './after-mount';
import {useEffect,useState} from 'react';
import {ShieldCheck,FileText,Upload,Download,ArrowUpRight,Plus,Check,CheckCircle2,Clock,AlertTriangle,HelpCircle,ExternalLink,Calendar,User,FolderOpen,FileCheck,FileSpreadsheet} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import type {ComplianceStatus} from '../lib/upgrade-schema';
import {VaultPanel} from './business-tools';
import {businessInsight,reviewSchema} from '../lib/admin-insights';

type FileRecord={id:string,name:string,mime:string,size:number,category:string,createdAt:string,shared?:boolean,restricted?:boolean};
const query=(workspace:string)=>'?workspace='+encodeURIComponent(workspace);

const statusLabels:Record<ComplianceStatus,{label:string,color:string,bg:string}>={
 not_started:{label:'Not Started',color:'#6b7280',bg:'#f3f4f6'},
 in_progress:{label:'In Progress',color:'#b45309',bg:'#fef3c7'},
 document_uploaded:{label:'Document Uploaded',color:'#1d4ed8',bg:'#dbeafe'},
 needs_review:{label:'Needs Review',color:'#c2410c',bg:'#ffedd5'},
 verified:{label:'Verified (Authorised)',color:'#15803d',bg:'#dcfce7'},
 expired:{label:'Expired',color:'#b91c1c',bg:'#fee2e2'},
 not_applicable:{label:'Not Applicable',color:'#4b5563',bg:'#f3f4f6'}
};

const requirementEvidenceMap:Record<string,{evidence:string,howTo:string,officialUrl?:string}>={
 'CIPC':{evidence:'COR14.3 / Registration Certificate',howTo:'Download directly from the CIPC BizPortal / eServices portal.',officialUrl:'https://eservices.cipc.co.za/'},
 'Tax compliance':{evidence:'SARS Tax Compliance Status (TCS) PIN document',howTo:'Generate your TCS PIN on SARS eFiling under Tax Compliance Status.',officialUrl:'https://www.sars.gov.za/individuals/how-do-i-get-my-tax-compliance-status/'},
 'CSD':{evidence:'CSD Supplier Registration Report with MAAA number',howTo:'Download your current supplier report from the Central Supplier Database.',officialUrl:'https://secure.csd.gov.za/'},
 'B-BBEE':{evidence:'B-BBEE Sworn Affidavit or SANAS Accredited Certificate',howTo:'Download the official DTI sworn affidavit template for EMEs or obtain an accredited certificate.'},
 'COIDA':{evidence:'Letter of Good Standing from Compensation Fund',howTo:'Request on the Dept of Employment & Labour ROE online portal.'},
 'UIF':{evidence:'UIF Compliance Certificate',howTo:'Obtain via uFiling or Dept of Employment & Labour.'},
 'POPIA':{evidence:'POPIA Compliance Checklist / Information Officer Registration',howTo:'Register your Information Officer with the Information Regulator.'},
 'Banking':{evidence:'Stamped Bank Confirmation Letter (under 3 months old)',howTo:'Download from your online banking profile.'},
 'Other':{evidence:'Industry licenses, permits or insurance certificates',howTo:'Attach documentation required for your specific trade.'}
};

export function ComplianceCommandCentre({data,workspace,role,save,onOpen}:{data:Workspace,workspace:string,role:string,save:(w:Workspace)=>Promise<boolean>,onOpen:(v:string,tab?:string)=>void}){
 const [files,setFiles]=useState<FileRecord[]>([]);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [selected,setSelected]=useState<string[]>([]);
 const [tenderTitle,setTenderTitle]=useState('Business Tender Document Pack');
 const [filterCategory,setFilterCategory]=useState<string>('All');
 const [showAddModal,setShowAddModal]=useState(false);
 const editable=['owner','editor'].includes(role);

 async function loadFiles(){
  if(workspace==='public-preview'){setFiles([]);return;}
  try{
   const r=await fetch('/api/vault'+query(workspace));
   const v=await r.json() as {files?:FileRecord[],error?:string};
   if(r.ok)setFiles(v.files||[]);
   else setMessage(v.error||'Vault unavailable.');
  }catch{
   setMessage('Could not load vault records.');
  }
 }

 useEffect(()=>afterMount(()=>{void loadFiles();}),[workspace]);

 const insight=businessInsight(data,files,reviewSchema.parse({}));
 const today=new Date().toISOString().slice(0,10);

 const totalRequirements=data.compliance.length;
 const completedRequirements=data.compliance.filter(c=>c.completed).length;
 const documentedRequirements=data.compliance.filter(c=>c.fileId&&files.some(f=>f.id===c.fileId)).length;
 const verifiedRequirements=data.compliance.filter(c=>c.status==='verified'&&c.fileId&&files.some(f=>f.id===c.fileId)).length;
 const missingRequirements=totalRequirements-documentedRequirements;
 const needsReviewCount=data.compliance.filter(c=>c.status==='needs_review'||(c.reviewDate&&c.reviewDate<today)).length;
 const upcomingExpiries=data.compliance.filter(c=>c.reviewDate&&c.reviewDate>=today&&c.reviewDate<=new Date(Date.parse(today+'T12:00:00Z')+30*86400000).toISOString().slice(0,10)).length;
 const readinessPercentage=totalRequirements>0?Math.round((documentedRequirements/totalRequirements)*100):0;

 async function toggleItemCompletion(id:string){
  if(!editable)return;
  const target=data.compliance.find(c=>c.id===id);
  if(!target)return;
  const nextCompleted=!target.completed;
  const nextCompliance=data.compliance.map(c=>c.id===id?{...c,completed:nextCompleted}:c);
  if(await save({...data,compliance:nextCompliance})){
   setMessage(`Updated: ${target.title} marked ${nextCompleted?'completed':'in progress'}.`);
  }
 }

 async function updateItemField(id:string,updates:Partial<Workspace['compliance'][number]>){
  if(!editable)return;
  const nextCompliance=data.compliance.map(c=>c.id===id?{...c,...updates}:c);
  if(await save({...data,compliance:nextCompliance})){
   setMessage('Requirement updated.');
  }
 }

 async function packTender(){
  setBusy(true);
  try{
   const r=await fetch('/api/tender-pack'+query(workspace),{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({files:selected,title:tenderTitle})
   });
   if(!r.ok)throw Error(await r.text());
   const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');
   a.href=url;
   a.download='business-tender-pack.zip';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setMessage('Tender document pack ready and downloaded. Review against specific tender specifications.');
  }catch(e){
   setMessage(e instanceof Error?e.message:'Unable to generate pack.');
  }finally{
   setBusy(false);
  }
 }

 const filteredItems=filterCategory==='All'
  ?data.compliance
  :data.compliance.filter(c=>c.category===filterCategory);

 return (
  <div className="compliance-command-centre" style={{display:'flex',flexDirection:'column',gap:'24px'}}>
   {/* Hero Command Bar */}
   <section className="panel" style={{background:'linear-gradient(135deg, #ede7f5 0%, #f8f6f9 60%, #e3ecd9 100%)',border:'1px solid #dcd3eb',borderRadius:'16px',padding:'28px',position:'relative',overflow:'hidden',boxShadow:'0 4px 20px rgba(116, 103, 145, 0.08)'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'20px'}}>
     <div style={{maxWidth:'640px'}}>
      <span className="eyebrow" style={{color:'#746791',fontWeight:700,letterSpacing:'1px',fontSize:'11px',textTransform:'uppercase'}}>BUSINESS COMPLIANCE COMMAND CENTRE</span>
      <h2 style={{fontSize:'28px',margin:'8px 0 12px 0',color:'#30283b',fontWeight:800,letterSpacing:'-0.5px'}}>Be ready when opportunity calls.</h2>
      <p style={{fontSize:'15px',color:'#525251',margin:0,lineHeight:1.6}}>
       Organise statutory documents, track review dates and maintain operational readiness for tenders, supply chains, and funding.
      </p>
      <div style={{display:'flex',gap:'10px',marginTop:'18px',flexWrap:'wrap'}}>
       <button className="btn primary" onClick={()=>onOpen('assets','Documents')} style={{display:'inline-flex',alignItems:'center',gap:'8px'}}>
        <Upload size={16}/> Upload compliance document
       </button>
       <button className="btn" onClick={()=>onOpen('create')} style={{background:'#fff',borderColor:'#bca9d6',color:'#30283b'}}>
        Create company profile <ArrowUpRight size={15}/>
       </button>
      </div>
     </div>

     {/* Readiness Ring Card */}
     <div style={{background:'#fff',padding:'20px 24px',borderRadius:'14px',border:'1px solid #e0d8ee',boxShadow:'0 2px 12px rgba(48,40,59,0.06)',display:'flex',alignItems:'center',gap:'20px',minWidth:'280px'}}>
      <div style={{position:'relative',width:'74px',height:'74px',borderRadius:'50%',background:`conic-gradient(#746791 ${readinessPercentage*3.6}deg, #ede7f5 0deg)`,display:'flex',alignItems:'center',justifyContent:'center'}}>
       <div style={{width:'58px',height:'58px',borderRadius:'50%',background:'#fff',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
        <strong style={{fontSize:'18px',color:'#30283b',fontWeight:800,lineHeight:1}}>{readinessPercentage}%</strong>
        <small style={{fontSize:'9px',color:'#746791',fontWeight:600}}>FILES</small>
       </div>
      </div>
      <div>
       <span style={{fontSize:'12px',textTransform:'uppercase',fontWeight:700,color:'#746791'}}>Document coverage</span>
       <div style={{fontSize:'13px',color:'#525251',marginTop:'4px'}}>
        <b>{documentedRequirements}</b> of <b>{totalRequirements}</b> have a saved document
       </div>
       <small style={{display:'block',color:'#888',fontSize:'11px',marginTop:'2px'}}>Internal preparation criteria</small>
      </div>
     </div>
    </div>
   </section>

   {/* Top KPIs */}
   <div className="stats" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))',gap:'14px'}}>
    <div className="panel" style={{padding:'18px',borderRadius:'12px',borderLeft:'4px solid #746791',background:'#fff'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Total Requirements</span>
     <strong style={{fontSize:'24px',color:'#30283b',display:'block',margin:'4px 0'}}>{totalRequirements}</strong>
     <small style={{color:'#746791'}}>Statutory & trade records</small>
    </div>
    <div className="panel" style={{padding:'18px',borderRadius:'12px',borderLeft:'4px solid #15803d',background:'#fff'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Documents attached</span>
     <strong style={{fontSize:'24px',color:'#15803d',display:'block',margin:'4px 0'}}>{documentedRequirements}</strong>
     <small style={{color:'#15803d'}}>{completedRequirements} tasks checked · {verifiedRequirements} marked verified</small>
    </div>
    <div className="panel" style={{padding:'18px',borderRadius:'12px',borderLeft:'4px solid #c2410c',background:'#fff'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Missing Requirements</span>
     <strong style={{fontSize:'24px',color:'#c2410c',display:'block',margin:'4px 0'}}>{missingRequirements}</strong>
     <small style={{color:'#c2410c'}}>Requires action</small>
    </div>
    <div className="panel" style={{padding:'18px',borderRadius:'12px',borderLeft:'4px solid #b45309',background:'#fff'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Upcoming Expiries</span>
     <strong style={{fontSize:'24px',color:'#b45309',display:'block',margin:'4px 0'}}>{upcomingExpiries}</strong>
     <small style={{color:'#b45309'}}>Due within 30 days</small>
    </div>
   </div>

   {/* Official Portals Strip */}
   <div className="panel" style={{padding:'16px 20px',borderRadius:'12px',background:'#faf9fc',border:'1px solid #eae5f1',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
    <span style={{fontSize:'13px',fontWeight:600,color:'#30283b',display:'inline-flex',alignItems:'center',gap:'8px'}}>
     <ShieldCheck size={18} style={{color:'#746791'}}/> Official statutory access portals:
    </span>
    <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
     <a className="btn small" href="https://eservices.cipc.co.za/" target="_blank" rel="noopener noreferrer" style={{background:'#fff'}}>
      CIPC eServices <ExternalLink size={13}/>
     </a>
     <a className="btn small" href="https://www.sars.gov.za/individuals/how-do-i-get-my-tax-compliance-status/" target="_blank" rel="noopener noreferrer" style={{background:'#fff'}}>
      SARS eFiling TCS <ExternalLink size={13}/>
     </a>
     <a className="btn small" href="https://secure.csd.gov.za/" target="_blank" rel="noopener noreferrer" style={{background:'#fff'}}>
      CSD Supplier Portal <ExternalLink size={13}/>
     </a>
    </div>
   </div>

   {message&&<div className="toast" role="status" style={{position:'static',margin:'0'}}><CheckCircle2 size={16}/>{message}</div>}

   {/* Interactive Functional Checklist */}
   <section className="panel form-panel" style={{borderRadius:'14px',border:'1px solid #e2dceb',background:'#fff',padding:'24px'}}>
    <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px',marginBottom:'18px'}}>
     <div>
      <span className="eyebrow" style={{color:'#746791'}}>ACTIONABLE PREPARATION</span>
      <h3 style={{fontSize:'20px',color:'#30283b',margin:'4px 0'}}>Statutory & Compliance Checklist</h3>
      <p style={{fontSize:'13px',color:'#6b7280',margin:0}}>
       Keep your business ready. Mark your internal preparation tasks complete and attach vault documents.
      </p>
     </div>
     <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
      {['All','CIPC','Tax compliance','CSD','B-BBEE','COIDA','UIF','POPIA','Banking'].map(cat=>(
       <button
        key={cat}
        type="button"
        onClick={()=>setFilterCategory(cat)}
        style={{
         fontSize:'12px',
         padding:'5px 12px',
         borderRadius:'20px',
         border:'1px solid '+(filterCategory===cat?'#746791':'#e5e7eb'),
         background:filterCategory===cat?'#ede7f5':'#fff',
         color:filterCategory===cat?'#30283b':'#525251',
         fontWeight:filterCategory===cat?700:500,
         cursor:'pointer'
        }}
       >
        {cat}
       </button>
      ))}
     </div>
    </div>

    {/* Checklist table/cards */}
    <div style={{display:'flex',flexDirection:'column',gap:'12px'}}>
     {filteredItems.map(item=>{
      const statusMeta=statusLabels[item.status||'not_started']||statusLabels.not_started;
      const isComplete=!!item.completed;
      const fileAttached=item.fileId&&files.some(f=>f.id===item.fileId);
      const isOverdue=item.reviewDate&&item.reviewDate<today;
      const guidance=requirementEvidenceMap[item.category]||requirementEvidenceMap['Other'];

      return (
       <article
        key={item.id}
        style={{
         border:'1px solid '+(isComplete?'#d1fae5':'#e5e7eb'),
         background:isComplete?'#fcfdfd':'#ffffff',
         borderRadius:'12px',
         padding:'18px 20px',
         display:'flex',
         flexDirection:'column',
         gap:'12px',
         transition:'border-color 0.2s ease'
        }}
       >
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'12px'}}>
         <div style={{display:'flex',alignItems:'flex-start',gap:'14px',flex:1}}>
          <input
           type="checkbox"
           checked={isComplete}
           disabled={!editable}
           onChange={()=>toggleItemCompletion(item.id)}
           aria-label={`Mark ${item.title} as completed`}
           style={{width:'20px',height:'20px',marginTop:'2px',cursor:editable?'pointer':'not-allowed',accentColor:'#746791'}}
          />
          <div>
           <div style={{display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap'}}>
            <strong style={{fontSize:'16px',color:'#30283b',textDecoration:isComplete?'line-through':'none'}}>{item.title}</strong>
            <span style={{fontSize:'11px',padding:'2px 8px',borderRadius:'10px',background:'#ede7f5',color:'#746791',fontWeight:600}}>{item.category}</span>
            <span style={{fontSize:'11px',padding:'2px 8px',borderRadius:'10px',background:statusMeta.bg,color:statusMeta.color,fontWeight:600}}>{statusMeta.label}</span>
            {isOverdue&&<span style={{fontSize:'11px',padding:'2px 8px',borderRadius:'10px',background:'#fee2e2',color:'#b91c1c',fontWeight:700}}>Review Overdue</span>}
           </div>
           <p style={{fontSize:'13px',color:'#525251',margin:'6px 0 0 0'}}>
            Required evidence: <b>{item.requiredEvidence||guidance.evidence}</b>
           </p>
           {guidance.howTo&&<small style={{display:'block',color:'#6b7280',fontSize:'12px',marginTop:'2px'}}>Guidance: {guidance.howTo}</small>}
          </div>
         </div>

         {/* Right actions */}
         <div style={{display:'flex',gap:'8px',alignItems:'center',flexWrap:'wrap'}}>
          {fileAttached?(
           <a className="btn small" href={'/api/vault/'+item.fileId+query(workspace)} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
            <FileText size={14}/> View file
           </a>
          ):(
           <button className="btn small" onClick={()=>onOpen('assets','Documents')} style={{display:'inline-flex',alignItems:'center',gap:'6px',borderColor:'#bca9d6',color:'#746791'}}>
            <Upload size={14}/> Upload document
           </button>
          )}
         </div>
        </div>

        {/* Detailed Controls Row */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'12px',paddingTop:'10px',borderTop:'1px dashed #f0edf5',fontSize:'12px',color:'#6b7280'}}>
         <div style={{display:'flex',gap:'16px',alignItems:'center',flexWrap:'wrap'}}>
          <span>
           <User size={13} style={{verticalAlign:'middle',marginRight:'4px'}}/>
           Owner: <b>{item.owner||'Business administrator'}</b>
          </span>
          <span>
           <Calendar size={13} style={{verticalAlign:'middle',marginRight:'4px'}}/>
           Review: <b>{item.reviewDate||'Not scheduled'}</b>
          </span>
          <span>
           File: <b>{fileAttached?files.find(f=>f.id===item.fileId)?.name||'Attached':'None'}</b>
          </span>
         </div>

         {editable&&(
          <details style={{fontSize:'12px'}}>
           <summary style={{cursor:'pointer',color:'#746791',fontWeight:600}}>Edit requirement settings</summary>
           <div style={{display:'flex',gap:'10px',marginTop:'8px',flexWrap:'wrap',alignItems:'center',background:'#fcfbfd',padding:'10px',borderRadius:'8px'}}>
            <label>
             Status:
             <select
              value={item.status||'not_started'}
              onChange={e=>updateItemField(item.id,{status:e.target.value as ComplianceStatus})}
              style={{marginLeft:'4px',fontSize:'12px',padding:'3px 6px',borderRadius:'4px'}}
             >
              {Object.entries(statusLabels).filter(([k])=>k!=='verified'||item.status==='verified').map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
             </select>
            </label>
            <label>
             Attach Vault File:
             <select
              value={item.fileId||''}
              onChange={e=>updateItemField(item.id,{fileId:e.target.value,status:e.target.value?'document_uploaded':item.status})}
              style={{marginLeft:'4px',fontSize:'12px',padding:'3px 6px',borderRadius:'4px'}}
             >
              <option value="">No file attached</option>
              {files.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
             </select>
            </label>
            <label>
             Review date:
             <input
              type="date"
              defaultValue={item.reviewDate||''}
              onBlur={e=>updateItemField(item.id,{reviewDate:e.target.value})}
              style={{marginLeft:'4px',fontSize:'12px',padding:'3px 6px',borderRadius:'4px'}}
             />
            </label>
           </div>
          </details>
         )}
        </div>
       </article>
      );
     })}

     {!filteredItems.length&&(
      <div className="quiet-empty" style={{padding:'32px',textAlign:'center'}}>
       <ShieldCheck size={32} style={{color:'#746791',margin:'0 auto 8px auto'}}/>
       <p style={{margin:0,color:'#525251'}}>No requirements registered for this category.</p>
      </div>
     )}
    </div>

    {/* Add Custom Requirement Button */}
    {editable&&(
     <div style={{marginTop:'18px'}}>
      {!showAddModal?(
       <button className="btn small" onClick={()=>setShowAddModal(true)} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
        <Plus size={14}/> Add compliance requirement
       </button>
      ):(
       <form
        onSubmit={async e=>{
         e.preventDefault();
         const f=new FormData(e.currentTarget);
         const newItem:Workspace['compliance'][number]={
          id:crypto.randomUUID(),
          title:String(f.get('title')||''),
          category:String(f.get('category')||'Other') as Workspace['compliance'][number]['category'],
          fileId:'',
          reviewDate:String(f.get('reviewDate')||''),
          notes:String(f.get('notes')||''),
          status:'not_started',
          owner:String(f.get('owner')||'Business administrator'),
          dueDate:'',
          completed:false,
          requiredEvidence:String(f.get('requiredEvidence')||'')
         };
         if(await save({...data,compliance:[...data.compliance,newItem]})){
          setShowAddModal(false);
          setMessage(`Added requirement: ${newItem.title}`);
         }
        }}
        style={{background:'#fcfbfd',padding:'18px',borderRadius:'12px',border:'1px solid #e0d8ee',display:'flex',flexDirection:'column',gap:'12px'}}
       >
        <strong style={{color:'#30283b'}}>Add new statutory requirement</strong>
        <div className="form-grid">
         <label className="field">
          <span>Requirement Name</span>
          <input name="title" required maxLength={160} placeholder="e.g. Compensation Fund Return of Earnings"/>
         </label>
         <label className="field">
          <span>Category</span>
          <select name="category" defaultValue="Other">
           {['CIPC','Tax compliance','CSD','B-BBEE','COIDA','UIF','POPIA','Banking','Other'].map(c=><option key={c} value={c}>{c}</option>)}
          </select>
         </label>
         <label className="field">
          <span>Required Evidence Document</span>
          <input name="requiredEvidence" maxLength={200} placeholder="e.g. Letter of Good Standing"/>
         </label>
         <label className="field">
          <span>Next Review Date</span>
          <input name="reviewDate" type="date"/>
         </label>
        </div>
        <div style={{display:'flex',gap:'8px'}}>
         <button className="btn primary" type="submit">Save Requirement</button>
         <button className="btn" type="button" onClick={()=>setShowAddModal(false)}>Cancel</button>
        </div>
       </form>
      )}
     </div>
    )}
   </section>

   {/* Funding Readiness Section */}
   <section className="panel form-panel" style={{borderRadius:'14px',border:'1px solid #d8ebd2',background:'linear-gradient(180deg, #f7faf5 0%, #ffffff 100%)',padding:'24px'}}>
    <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'12px'}}>
     <div>
      <span className="eyebrow" style={{color:'#2d6a4f'}}>FUNDING READINESS BASELINE</span>
      <h3 style={{fontSize:'20px',color:'#1b4332',margin:'4px 0'}}>Investment & Grant Evidence Pack</h3>
      <p style={{fontSize:'13px',color:'#525251',margin:0}}>
       Funding institutions and grant programs evaluate statutory compliance alongside clear financial management records.
      </p>
     </div>
     <button className="btn" onClick={()=>onOpen('growth')} style={{background:'#e3ecd9',borderColor:'#b7d5a5',color:'#2d6a4f',fontWeight:600}}>
      Explore funding opportunities in Grow <ArrowUpRight size={15}/>
     </button>
    </div>

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))',gap:'14px',marginTop:'18px'}}>
     {insight.fundingChecks.map(check=>(
      <div key={check.name} style={{padding:'14px 16px',borderRadius:'10px',background:'#fff',border:'1px solid #e1eedb',display:'flex',alignItems:'center',gap:'12px'}}>
       <span style={{width:'24px',height:'24px',borderRadius:'50%',background:check.done?'#dcfce7':'#f3f4f6',color:check.done?'#15803d':'#9ca3af',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',fontWeight:700}}>
        {check.done?'✓':'○'}
       </span>
       <div>
        <strong style={{fontSize:'14px',color:'#30283b'}}>{check.name}</strong>
        <small style={{display:'block',color:check.done?'#15803d':'#6b7280',fontSize:'12px'}}>{check.done?'Recorded in workspace':'Pending'}</small>
       </div>
      </div>
     ))}
    </div>
   </section>

   {/* Opportunity Tender Pack Builder */}
   <section className="panel form-panel tender-builder" style={{borderRadius:'14px',border:'1px solid #e2dceb',background:'#fff',padding:'24px'}}>
    <span className="eyebrow" style={{color:'#746791'}}>OPPORTUNITY PACK EXPORT</span>
    <h3 style={{fontSize:'20px',color:'#30283b',margin:'4px 0'}}>Build once. Take with you.</h3>
    <p style={{fontSize:'13px',color:'#525251',margin:'0 0 16px 0'}}>
     Select saved vault files to compile an offline ZIP bundle for your review before a tender response or partner application.
    </p>

    <label className="field" style={{marginBottom:'14px'}}>
     <span>Tender / Pack Title</span>
     <input value={tenderTitle} maxLength={160} onChange={e=>setTenderTitle(e.target.value)} style={{maxWidth:'500px'}}/>
    </label>

    <div className="pack-files" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(240px, 1fr))',gap:'10px',maxHeight:'220px',overflowY:'auto',padding:'12px',background:'#faf9fc',borderRadius:'10px',border:'1px solid #eae5f1'}}>
     {files.map(f=>(
      <label className="check-label" key={f.id} style={{fontSize:'13px',cursor:'pointer'}}>
       <input
        type="checkbox"
        checked={selected.includes(f.id)}
        onChange={e=>setSelected(e.target.checked?[...selected,f.id]:selected.filter(id=>id!==f.id))}
        style={{accentColor:'#746791'}}
       />
       {f.name}
      </label>
     ))}
     {!files.length&&<span style={{fontSize:'13px',color:'#888'}}>Upload files to your vault first to compile packs.</span>}
    </div>

    <div className="button-row" style={{marginTop:'16px',display:'flex',gap:'10px',alignItems:'center',flexWrap:'wrap'}}>
     <button className="btn primary" disabled={busy||!selected.length} onClick={packTender} style={{display:'inline-flex',alignItems:'center',gap:'8px'}}>
      <Download size={16}/> Download selected files as ZIP ({selected.length})
     </button>
     {editable&&selected.length>0&&(
      <button className="btn" onClick={async()=>{
       if(await save({...data,tenders:[...data.tenders,{id:crypto.randomUUID(),title:tenderTitle,reference:'',due:'',notes:'Review against tender specifications before submission.',selectedFiles:selected,checks:[]}]})){
        setMessage('Pack configuration saved for reuse.');
       }
      }}>
       Save pack selection
      </button>
     )}
    </div>
   </section>

   {/* Vault Panel for uploads */}
   <VaultPanel workspace={workspace} role={role} onChange={loadFiles}/>
  </div>
 );
}
