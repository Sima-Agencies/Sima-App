'use client';
import {useState} from 'react';
import {ArrowUpRight,CalendarDays,ScanLine,FileText,ReceiptText,ShieldCheck,Palette,ShoppingBasket,SearchCheck,BriefcaseBusiness,ArrowRight} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {financialSummary} from '../lib/connected-work';
import {BusinessTrendChart} from './business-trend-chart';
import {OverviewTaskChecks} from './overview-task-checks';
import {CustomizableBlock} from './workspace-layout';

type CreateAction='invoice'|'quote'|'customer'|'upload'|'task'|'project'|'flyer'|'profile';
export function HomeDashboard({data,brandCount,onOpen,onCreate,onTaskChange}:{data:Workspace;brandCount:number;onOpen:(view:string,tab?:string)=>void;onCreate:(action:CreateAction)=>void;onTaskChange?:(project:string,task:string,done:boolean)=>Promise<boolean>}){
 const [compactView,setCompactView]=useState('Tools');
 const [section,setSection]=useState('Cash flow');
 const finance=financialSummary(data),today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const due=data.jobs.flatMap(job=>job.tasks.filter(task=>!task.done&&task.due&&task.due<=today).map(task=>({...task,project:job.title}))).sort((a,b)=>a.due.localeCompare(b.due));
 const filings=data.taxFilings.filter(f=>f.status!=='filed'&&f.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 const reviews=data.clientProjects.filter(p=>['client','approval'].includes(p.waiting)).length;
 const active=data.jobs.filter(job=>job.status!=='completed');
 const deals=data.crmDeals||[],stages=[{name:'New',match:['New lead','Contacted']},{name:'Qualified',match:['Qualified']},{name:'Proposal',match:['Proposal']},{name:'Won',match:['Won']}];
 const maxStage=Math.max(1,...stages.map(stage=>deals.filter(deal=>stage.match.includes(deal.stage)).length));
 const documented=data.compliance.filter(item=>!!item.fileId).length,readiness=data.compliance.length?Math.round(documented/data.compliance.length*100):0;
 const profilePercent = Math.round(brandCount / 6 * 100);
 const shortcuts = [
  {id:'tenders', label:'Tenders', description:'Find open bids', icon:SearchCheck, view:'growth', tab:'Tender Notifier'},
  {id:'scan', label:'Scan documents', description:'Capture or upload', icon:ScanLine, view:'finance', tab:'Scan documents'},
  {id:'design', label:'Design studio', description:'Design screens and prototypes', icon:Palette, view:'create', tab:'Design studio'},
  {id:'pos', label:'Point of sale', description:'Record a sale', icon:ShoppingBasket, view:'finance', tab:'Point of sale'},
 ] as const;
 return <div className="home-dashboard focus-home" data-compact-view={compactView}>
  <nav className="home-screen-switch" aria-label="Home screen">{['Tools','Insights'].map(v=><button type="button" key={v} aria-pressed={compactView===v} onClick={()=>setCompactView(v)}>{v}</button>)}</nav>
  <section className="home-launchpad" aria-label="Profile and quick actions">
   <CustomizableBlock id="home.profile" title="Business profile" view="profile" className="home-profile-block">
    {label=><button type="button" className="home-profile-link" onClick={()=>onOpen('profile')}>
      <span className="home-profile-ring" aria-hidden="true" style={{backgroundImage:`conic-gradient(var(--home-ring-fill) ${profilePercent}%, var(--home-ring-track) 0)`}}>
       <strong>{profilePercent}%</strong>
      </span>
      <span className="home-entry-copy"><b>{label}</b><small>{brandCount} of 6 details complete</small></span>
    </button>}
   </CustomizableBlock>
   {shortcuts.map(({id,label,description,icon:Icon,view,tab})=>
     <CustomizableBlock key={id} id={'home.'+id} title={label} view={view} tab={tab} className={'home-entry home-entry-'+id}>
      {title=><button type="button" className="home-entry-link" onClick={()=>onOpen(view,tab)}>
       <span className="home-entry-icon"><Icon size={22} aria-hidden="true"/></span>
       <span className="home-entry-copy"><b>{title}</b><small>{description}</small></span>
      </button>}
     </CustomizableBlock>)}
  </section>
  <nav className="home-focus-tabs" aria-label="Home views">{['Cash flow','Sales','Priorities','Readiness'].map(item=><button type="button" key={item} aria-pressed={section===item} onClick={()=>setSection(item)}>{item}{item==='Priorities'&&due.length+reviews>0&&<span>{due.length+reviews}</span>}</button>)}</nav>
  <div className="home-focus-panel" hidden={section!=='Cash flow'}><CustomizableBlock id="home.cash-flow" title="Income and expenses" view="finance" tab="Overview" className="panel home-chart-card">{label=><><div className="home-card-heading"><div><span className="eyebrow">MONEY IN MOTION</span><h3>{label}</h3></div><button className="text-btn" onClick={()=>onOpen('finance','Overview')}>Finance <ArrowUpRight size={15}/></button></div><BusinessTrendChart data={data}/></>}</CustomizableBlock></div>
  <div className="home-focus-panel" hidden={section!=='Sales'}><CustomizableBlock id="home.sales" title="Sales pipeline" view="crm" tab="Pipeline" className="panel home-summary-card">{label=><><div className="home-card-heading"><div><span className="eyebrow">SALES PIPELINE</span><h3>{label}</h3></div><button className="text-btn" onClick={()=>onOpen('crm','Pipeline')}>Sales <ArrowUpRight size={15}/></button></div><div className="home-pipeline">{stages.map(stage=>{const rows=deals.filter(deal=>stage.match.includes(deal.stage)),value=rows.reduce((sum,deal)=>sum+deal.value,0);return <button key={stage.name} onClick={()=>onOpen('crm','Pipeline')} aria-label={`${stage.name}: ${rows.length} deals worth ${money(value)}`}><span><b>{stage.name}</b><small>{rows.length} · {money(value)}</small></span><span className="home-pipeline-track"><i style={{width:(rows.length?Math.max(10,rows.length/maxStage*100):0)+'%'}}/></span></button>})}</div></>}</CustomizableBlock></div>
  <div className="home-focus-panel" hidden={section!=='Priorities'}><CustomizableBlock id="home.priorities" title="Your next useful step" view="tasks" className="panel home-today-card">{label=><><div className="home-card-heading"><div><span className="eyebrow">TODAY</span><h3>{label}</h3></div><button className="text-btn" onClick={()=>onOpen('notifications')}>All updates <ArrowUpRight size={15}/></button></div>{filings[0]&&<button className="home-priority-row" onClick={()=>onOpen('finance','Tax filings')}><CalendarDays size={17}/><span><b>{filings[0].type.replaceAll('_',' ')} filing</b><small>{filings[0].dueDate<today?'Overdue':'Due '+filings[0].dueDate}</small></span><ArrowRight size={16}/></button>}{finance.outstanding>0&&<button className="home-priority-row" onClick={()=>onOpen('create','Invoices')}><ReceiptText size={17}/><span><b>Follow up on issued invoices</b><small>{money(finance.outstanding)} still to collect</small></span><ArrowRight size={16}/></button>}{reviews>0&&<button className="home-priority-row" onClick={()=>onOpen('projects','Sima projects')}><FileText size={17}/><span><b>{reviews} SIMA project review{reviews===1?'':'s'}</b><small>Check deliverables and feedback</small></span><ArrowRight size={16}/></button>}<OverviewTaskChecks data={data} onChange={onTaskChange}/>{!due.length&&!filings.length&&!finance.outstanding&&!reviews&&<p className="home-clear">Nothing urgent recorded. Add a task when you’re ready.</p>}<button className="text-btn home-add-task" onClick={()=>onCreate('task')}>Add task <ArrowUpRight size={15}/></button></>}</CustomizableBlock></div>
  <div className="home-focus-panel home-readiness-panels" hidden={section!=='Readiness'}><CustomizableBlock id="home.readiness" title="Business readiness" view="compliance" tab="Readiness" className="panel home-summary-card">{label=><><div className="home-card-heading"><div><span className="eyebrow">READINESS</span><h3>{label}</h3></div><ShieldCheck size={20}/></div><div className="home-readiness-visual"><div className="home-readiness-ring" style={{background:`conic-gradient(#746791 ${readiness*3.6}deg,#eae3f1 0)`}}><span>{readiness}%</span></div><p><b>{documented} of {data.compliance.length}</b> records with a file.<small>Evidence needs its own review.</small></p></div><button className="text-btn" onClick={()=>onOpen('compliance','Readiness')}>Review documents <ArrowUpRight size={15}/></button></>}</CustomizableBlock><CustomizableBlock id="home.projects" title="Active work" view="projects" className="panel home-summary-card">{label=><><div className="home-card-heading"><div><span className="eyebrow">PROJECTS</span><h3>{label}</h3></div><BriefcaseBusiness size={20}/></div><div className="home-project-list">{active.slice(0,2).map(job=>{const done=job.tasks.filter(task=>task.done).length;return <button key={job.id} onClick={()=>onOpen('projects')}><span><b>{job.title}</b><small>{done} of {job.tasks.length} tasks complete</small></span><span className="home-project-track"><i style={{width:(job.tasks.length?done/job.tasks.length*100:0)+'%'}}/></span></button>})}{!active.length&&<p>No active projects recorded.</p>}</div><button className="text-btn" onClick={()=>onOpen('projects')}>Open projects <ArrowUpRight size={15}/></button></>}</CustomizableBlock></div>
 </div>;
}
