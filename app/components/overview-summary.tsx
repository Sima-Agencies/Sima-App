'use client';
import {useState} from 'react';
import {ArrowRight,ArrowUpRight,BriefcaseBusiness,CalendarDays,CheckSquare,FileText,FolderUp,ReceiptText,ShieldCheck,TrendingUp,Users} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {financialSummary} from '../lib/connected-work';
import {ActivityChart} from '../app/hub-tools';
import {CategoryBoard} from './category-board';
import {OverviewTaskChecks} from './overview-task-checks';

type Insight='Finance'|'Sales'|'Work'|'Readiness';
export function OverviewSummary({data,onOpen,onTaskChange,onCreate}:{data:Workspace,onOpen:(view:string,tab?:string)=>void,onCreate:(action:'invoice'|'quote'|'customer'|'upload'|'task'|'project'|'flyer'|'profile')=>void,onTaskChange?:(project:string,task:string,done:boolean)=>Promise<boolean>}){
 const [insight,setInsight]=useState<Insight>('Finance');
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const finance=financialSummary(data);
 const tasks=data.jobs.flatMap(j=>j.tasks.filter(t=>!t.done).map(t=>({...t,project:j.title,projectId:j.id}))).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
 const due=tasks.filter(t=>t.due&&t.due<=today);
 const active=data.jobs.filter(j=>j.status!=='completed');
 const quotes=data.quotes.filter(q=>q.status==='sent');
 const deals=data.crmDeals||[];
 const reviews=data.clientProjects.filter(j=>['client','approval'].includes(j.waiting));
 const meetings=(data.operatingRecords||[]).filter(r=>r.kind==='meeting'&&r.date>=today&&r.status!=='completed').sort((a,b)=>a.date.localeCompare(b.date));
 const complianceTotal=data.compliance.length,complianceReady=data.compliance.filter(c=>!!c.fileId).length;
 const focus=due[0]||tasks[0];
 const metrics=[
  {label:'Outstanding invoices',value:money(finance.outstanding),icon:ReceiptText,view:'finance',tab:'Overview',tone:'peach'},
  {label:'Tasks due',value:String(due.length),icon:CheckSquare,view:'tasks',tone:'lavender'},
  {label:'Active projects',value:String(active.length),icon:BriefcaseBusiness,view:'projects',tone:'blue'},
  {label:'Open quotations',value:String(quotes.length),icon:FileText,view:'create',tab:'Quotations',tone:'green'}
 ];
 return <div className="hub-home">
  <section className="home-priority" aria-label="Today’s priorities"><div className="home-priority-copy"><span className="eyebrow">START HERE · YOUR BUSINESS TODAY</span><h2>One clear next move.</h2><p>{focus?`${focus.title} · ${focus.project}${focus.due?' · '+(focus.due<today?'Overdue':'Due '+focus.due):''}`:finance.outstanding>0?'Review the invoices waiting for payment.':'You’re up to date. Choose what you want to move forward.'}</p><button className="btn lime" onClick={()=>onOpen(focus?'tasks':finance.outstanding>0?'finance':'create')}>{focus?'Open this task':finance.outstanding>0?'Review invoices':'Create something'} <ArrowRight size={16}/></button></div><div className="home-priority-photo"><img src="/assets/business-team.jpg" alt="Business team planning their next step" loading="lazy"/><span>{due.length} due today · {reviews.length} SIMA reviews</span></div></section>
  <CategoryBoard view="home" data={data} onOpen={onOpen}/>
  <div className="home-metrics" aria-label="Business snapshot">{metrics.map(item=>{const Icon=item.icon;return <button key={item.label} className={'home-metric '+item.tone} onClick={()=>onOpen(item.view,item.tab)}><span className="home-metric-top"><Icon size={19}/><ArrowUpRight size={16}/></span><strong>{item.value}</strong><span>{item.label}</span></button>})}</div>
  <section className="home-actions"><div><span className="eyebrow">DO SOMETHING USEFUL</span><h2>Quick actions</h2></div><div className="home-action-list">{[
   {label:'Create invoice',icon:ReceiptText,action:'invoice'},
   {label:'Prepare quote',icon:FileText,action:'quote'},
   {label:'Add customer',icon:Users,action:'customer'},
   {label:'Upload a file',icon:FolderUp,action:'upload'},
   {label:'Create task',icon:CheckSquare,action:'task'}
  ].map(item=>{const Icon=item.icon;return <button key={item.label} onClick={()=>onCreate(item.action as Parameters<typeof onCreate>[0])}><Icon size={18}/><span>{item.label}</span><ArrowUpRight size={15}/></button>})}</div></section>
  <section className="home-insights"><div className="home-insights-heading"><div><span className="eyebrow">ONE VIEW AT A TIME</span><h2>Explore your business</h2><p>Choose a snapshot, then open the full workspace when you’re ready.</p></div><button className="text-btn" onClick={()=>onOpen('performance')}>All analysis <ArrowUpRight size={16}/></button></div><div className="home-insight-tabs" role="tablist" aria-label="Business snapshots">{(['Finance','Sales','Work','Readiness'] as const).map(label=><button role="tab" aria-selected={insight===label} className={insight===label?'active':''} key={label} onClick={()=>setInsight(label)}>{label}</button>)}</div>
   {insight==='Finance'&&<div className="home-insight-grid"><section className="panel home-insight-card"><span className="eyebrow">MONEY IN MOTION</span><h3>Income and expenses</h3><ActivityChart data={data}/><p>Recorded receipts {money(finance.paid)} · Expenses {money(finance.expenses)}</p><button className="text-btn" onClick={()=>onOpen('finance','Overview')}>Open Finance <ArrowUpRight size={16}/></button></section><section className="home-insight-feature finance"><TrendingUp size={25}/><strong>{money(finance.outstanding)}</strong><span>Still to collect from issued invoices</span><button onClick={()=>onOpen('create','Invoices')}>Review invoices <ArrowRight size={16}/></button></section></div>}
   {insight==='Sales'&&<div className="home-insight-grid"><section className="panel home-insight-card"><span className="eyebrow">CUSTOMER JOURNEY</span><h3>From first conversation to sale</h3><div className="home-stage-list">{['New lead','Qualified','Proposal','Won'].map(stage=><div key={stage}><span>{stage}</span><strong>{deals.filter(d=>d.stage===stage).length}</strong></div>)}</div><button className="text-btn" onClick={()=>onOpen('crm','Pipeline')}>Open Sales <ArrowUpRight size={16}/></button></section><section className="home-insight-feature sales"><Users size={25}/><strong>{data.contacts.length}</strong><span>Saved customer contacts</span><button onClick={()=>onOpen('crm','Enquiries')}>Capture an enquiry <ArrowRight size={16}/></button></section></div>}
   {insight==='Work'&&<div className="home-insight-grid"><section className="panel home-insight-card"><span className="eyebrow">PEOPLE & PROGRESS</span><h3>Keep work moving</h3><OverviewTaskChecks data={data} onChange={onTaskChange}/><button className="text-btn" onClick={()=>onOpen('tasks')}>All tasks <ArrowUpRight size={16}/></button></section><section className="home-insight-feature work"><BriefcaseBusiness size={25}/><strong>{active.length}</strong><span>Projects in progress</span><button onClick={()=>onOpen('projects')}>Open projects <ArrowRight size={16}/></button></section></div>}
   {insight==='Readiness'&&<div className="home-insight-grid"><section className="panel home-insight-card"><span className="eyebrow">BUSINESS READINESS</span><h3>Know what needs evidence</h3><div className="home-readiness"><strong>{complianceReady}<small> / {complianceTotal||0}</small></strong><p>Compliance records with an attached file. Review status separately in Compliance.</p></div><button className="text-btn" onClick={()=>onOpen('compliance')}>Open readiness <ArrowUpRight size={16}/></button></section><section className="home-insight-feature readiness"><ShieldCheck size={25}/><strong>{complianceTotal-complianceReady}</strong><span>Records without an attached file</span><button onClick={()=>onOpen('compliance','Readiness')}>See what is missing <ArrowRight size={16}/></button></section></div>}
  </section>
  <section className="home-next"><div><span className="eyebrow">COMING UP</span><h2>Keep tomorrow in view</h2>{meetings.slice(0,2).map(m=><button key={m.id} className="home-next-row" onClick={()=>onOpen('operations','Daily records')}><CalendarDays size={17}/><span>{m.title}<small>{m.date}</small></span><ArrowUpRight size={16}/></button>)}{!meetings.length&&<p>No meetings recorded. Add one in Operations when you are ready.</p>}</div><div><span className="eyebrow">YOUR WORK WITH SIMA</span><h2>A team in your corner</h2><p>{reviews.length?`${reviews.length} project${reviews.length===1?'':'s'} waiting for your review.`:'Project updates, files and service requests live in Help Desk.'}</p><button className="btn primary" onClick={()=>onOpen('desk')}>Open Help Desk <ArrowUpRight size={16}/></button></div></section>
 </div>;
}
