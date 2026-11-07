'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {financialSummary} from '../lib/connected-work';
import {ActivityChart} from '../app/hub-tools';
import {CategoryBoard} from './category-board';
import {OverviewTaskChecks} from './overview-task-checks';
import {
 ArrowUpRight,
 CalendarDays,
 CheckSquare,
 ReceiptText,
 BriefcaseBusiness,
 TrendingUp,
 ArrowDownRight,
 Users,
 ShieldCheck,
 Sparkles,
 Clock,
 DollarSign,
 CheckCircle2,
 AlertCircle,
 Target
} from 'lucide-react';

export function OverviewSummary({
 data,
 onOpen,
 onTaskChange,
 onCreate
}:{
 data:Workspace,
 onOpen:(view:string,tab?:string)=>void,
 onCreate:(action:'invoice'|'quote'|'customer'|'upload'|'task'|'project'|'flyer'|'profile')=>void,
 onTaskChange?:(project:string,task:string,done:boolean)=>Promise<boolean>
}){
 const [timeRange,setTimeRange]=useState<'monthly'|'quarterly'|'yearly'>('monthly');

 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const finance=financialSummary(data);

 const allTasks=data.jobs.flatMap(j=>j.tasks.map(t=>({...t,project:j.title,projectId:j.id})));
 const pendingTasks=allTasks.filter(t=>!t.done);
 const urgentTasks=pendingTasks.filter(t=>t.due&&t.due<=today).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
 const futureTasks=pendingTasks.filter(t=>!t.due||t.due>today).slice(0,4);

 const pendingQuotes=data.quotes.filter(q=>q.status==='sent');
 const activeProjects=data.jobs.filter(j=>j.status!=='completed');

 // CRM Pipeline summary
 const deals=data.crmDeals||[];
 const newLeads=deals.filter(d=>d.stage==='New lead'||d.stage==='Contacted');
 const qualifiedLeads=deals.filter(d=>d.stage==='Qualified');
 const proposals=deals.filter(d=>d.stage==='Proposal');
 const wonDeals=deals.filter(d=>d.stage==='Won');
 const totalDealValue=deals.reduce((sum,d)=>sum+(d.value||0),0);

 // Active projects progress
 const projectProgress=activeProjects.slice(0,3).map(p=>{
  const total=p.tasks.length;
  const done=p.tasks.filter(t=>t.done).length;
  const pct=total>0?Math.round((done/total)*100):0;
  return {...p,total,done,pct};
 });

 // Compliance readiness
 const complianceTotal=data.compliance.length;
 const complianceDone=data.compliance.filter(c=>!!c.fileId).length;
 const compliancePct=complianceTotal>0?Math.round((complianceDone/complianceTotal)*100):0;

 // Calendar / Event strip
 const upcomingEvents=[
  ...urgentTasks.slice(0,2).map(t=>({id:t.id,title:t.title,sub:t.project,date:t.due,kind:'Task Due',color:'#c2410c'})),
  ...(data.operatingRecords||[]).filter(r=>r.kind==='meeting'&&r.date>=today).slice(0,2).map(m=>({id:m.id,title:m.title,sub:'Client / Team Meeting',date:m.date,kind:'Meeting',color:'#746791'})),
  ...data.invoices.filter(i=>i.status!=='paid'&&i.dueDate&&i.dueDate>=today).slice(0,2).map(i=>({id:i.id,title:i.title+' ('+i.number+')',sub:money(i.lines.reduce((s,l)=>s+(l.quantity*l.rate),0)),date:i.dueDate,kind:'Invoice Due',color:'#1d4ed8'}))
 ].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);

 return (
  <div className="overview-summary" style={{display:'flex',flexDirection:'column',gap:'28px'}}>
   {/* 3.1 MOVE THE TWO MAIN BOARDS TO THE VERY TOP */}
   <div className="home-top-boards">
    <CategoryBoard view="home" data={data} onOpen={onOpen}/>
   </div>

   {/* 3.2 VISUAL BUSINESS SUMMARY - Differentiated KPI Cards */}
   <div className="dashboard-kpis" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(180px, 1fr))',gap:'14px'}}>
    {/* Revenue Card */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #e2dceb',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#746791',textTransform:'uppercase',letterSpacing:'0.5px'}}>Recorded Revenue</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#ede7f5',color:'#746791',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <TrendingUp size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#30283b',margin:'12px 0 4px 0',fontWeight:800}}>{money(finance.paid)}</strong>
     <button className="text-btn" onClick={()=>onOpen('finance')} style={{fontSize:'12px',color:'#746791',padding:0,textAlign:'left',fontWeight:600}}>
      View cash flow ↗
     </button>
    </div>

    {/* Outstanding Invoices */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #fed7aa',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#c2410c',textTransform:'uppercase',letterSpacing:'0.5px'}}>Outstanding</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#ffedd5',color:'#c2410c',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <ReceiptText size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#c2410c',margin:'12px 0 4px 0',fontWeight:800}}>{money(finance.outstanding)}</strong>
     <button className="text-btn" onClick={()=>onOpen('finance')} style={{fontSize:'12px',color:'#c2410c',padding:0,textAlign:'left',fontWeight:600}}>
      Follow up invoices ↗
     </button>
    </div>

    {/* Recorded Expenses */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #e5e7eb',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#525251',textTransform:'uppercase',letterSpacing:'0.5px'}}>Recorded Expenses</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#f3f4f6',color:'#525251',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <ArrowDownRight size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#525251',margin:'12px 0 4px 0',fontWeight:800}}>{money(finance.expenses)}</strong>
     <button className="text-btn" onClick={()=>onOpen('finance')} style={{fontSize:'12px',color:'#525251',padding:0,textAlign:'left',fontWeight:600}}>
      Expense breakdown ↗
     </button>
    </div>

    {/* Active Projects */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #bfdbfe',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#1d4ed8',textTransform:'uppercase',letterSpacing:'0.5px'}}>Active Projects</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#dbeafe',color:'#1d4ed8',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <BriefcaseBusiness size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#1d4ed8',margin:'12px 0 4px 0',fontWeight:800}}>{activeProjects.length}</strong>
     <button className="text-btn" onClick={()=>onOpen('projects')} style={{fontSize:'12px',color:'#1d4ed8',padding:0,textAlign:'left',fontWeight:600}}>
      Project workspaces ↗
     </button>
    </div>

    {/* Pending Quotations */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #e9d5ff',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#7e22ce',textTransform:'uppercase',letterSpacing:'0.5px'}}>Open Quotations</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#f3e8ff',color:'#7e22ce',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <CalendarDays size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#7e22ce',margin:'12px 0 4px 0',fontWeight:800}}>{pendingQuotes.length}</strong>
     <button className="text-btn" onClick={()=>onOpen('create','Quotations')} style={{fontSize:'12px',color:'#7e22ce',padding:0,textAlign:'left',fontWeight:600}}>
      Review quotes ↗
     </button>
    </div>

    {/* Tasks Needing Attention */}
    <div className="panel kpi-card" style={{padding:'18px',borderRadius:'14px',background:'#ffffff',border:'1px solid #fecaca',boxShadow:'0 2px 10px rgba(48,40,59,0.04)',display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{fontSize:'12px',fontWeight:700,color:'#b91c1c',textTransform:'uppercase',letterSpacing:'0.5px'}}>Urgent Tasks</span>
      <span style={{width:'32px',height:'32px',borderRadius:'8px',background:'#fee2e2',color:'#b91c1c',display:'flex',alignItems:'center',justifyContent:'center'}}>
       <CheckSquare size={16}/>
      </span>
     </div>
     <strong style={{fontSize:'24px',color:'#b91c1c',margin:'12px 0 4px 0',fontWeight:800}}>{urgentTasks.length}</strong>
     <button className="text-btn" onClick={()=>onOpen('tasks')} style={{fontSize:'12px',color:'#b91c1c',padding:0,textAlign:'left',fontWeight:600}}>
      Action priorities ↗
     </button>
    </div>
   </div>

   {/* Quick Action Ribbon */}
   <section className="home-quick-actions" aria-label="Quick actions" style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
    <button onClick={()=>onCreate('invoice')} style={{borderRadius:'10px',fontWeight:600}}>+ Create invoice</button>
    <button onClick={()=>onCreate('quote')} style={{borderRadius:'10px',fontWeight:600}}>+ Create quotation</button>
    <button onClick={()=>onCreate('customer')} style={{borderRadius:'10px',fontWeight:600}}>+ Add customer / lead</button>
    <button onClick={()=>onCreate('upload')} style={{borderRadius:'10px',fontWeight:600}}>↑ Upload document</button>
    <button onClick={()=>onCreate('task')} style={{borderRadius:'10px',fontWeight:600}}>✓ Add task</button>
    <button onClick={()=>onOpen('compliance')} style={{borderRadius:'10px',fontWeight:600,background:'#ede7f5',color:'#746791'}}>
     Check compliance readiness ↗
    </button>
   </section>

   {/* Financial Overview + Tasks & Priorities Grid */}
   <div className="overview-summary-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(340px, 1fr))',gap:'20px'}}>
    {/* Financial Chart Infographic */}
    <section className="panel chart-panel" style={{borderRadius:'16px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee',boxShadow:'0 4px 16px rgba(48,40,59,0.04)'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
      <div>
       <span className="eyebrow" style={{color:'#746791'}}>BUSINESS PULSE</span>
       <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>Financial Performance (ZAR)</h3>
      </div>
      <div style={{display:'flex',gap:'6px'}}>
       {(['monthly','quarterly','yearly'] as const).map(range=>(
        <button
         key={range}
         type="button"
         onClick={()=>setTimeRange(range)}
         style={{
          fontSize:'11px',
          padding:'4px 8px',
          borderRadius:'6px',
          border:'1px solid '+(timeRange===range?'#746791':'#e5e7eb'),
          background:timeRange===range?'#ede7f5':'#fff',
          color:timeRange===range?'#30283b':'#6b7280',
          fontWeight:timeRange===range?700:500,
          cursor:'pointer',
          textTransform:'capitalize'
         }}
        >
         {range}
        </button>
       ))}
      </div>
     </div>

     <ActivityChart data={data}/>

     <div className="summary-finance-foot" style={{display:'flex',justifyContent:'space-between',marginTop:'18px',paddingTop:'14px',borderTop:'1px solid #f0edf5'}}>
      <span>Recorded receipts: <b style={{color:'#15803d'}}>{money(finance.paid)}</b></span>
      <span>Recorded expenses: <b style={{color:'#525251'}}>{money(finance.expenses)}</b></span>
     </div>
     <small style={{display:'block',color:'#888',fontSize:'11px',marginTop:'6px'}}>
      Based on saved documents and manual accounting records in ZAR.
     </small>
    </section>

    {/* Actionable Tasks & Priorities */}
    <section className="panel form-panel" style={{borderRadius:'16px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee',boxShadow:'0 4px 16px rgba(48,40,59,0.04)'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'14px'}}>
      <div>
       <span className="eyebrow" style={{color:'#c2410c'}}>DAILY PRIORITIES</span>
       <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>Tasks Requiring Attention</h3>
      </div>
      <button className="text-btn" onClick={()=>onOpen('tasks')} style={{fontSize:'12px',fontWeight:600,color:'#746791'}}>
       Open tasks ({pendingTasks.length}) ↗
      </button>
     </div>

     <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
      {urgentTasks.slice(0,4).map(t=>(
       <div
        key={t.id}
        style={{
         display:'flex',
         alignItems:'center',
         justifyContent:'space-between',
         padding:'10px 14px',
         borderRadius:'10px',
         background:'#fef8f6',
         border:'1px solid #fce8e2'
        }}
       >
        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
         <input
          type="checkbox"
          checked={false}
          onChange={()=>onTaskChange?.(t.projectId,t.id,true)}
          style={{accentColor:'#c2410c',cursor:'pointer',width:'17px',height:'17px'}}
          aria-label={`Mark task ${t.title} done`}
         />
         <div>
          <b style={{fontSize:'13px',color:'#30283b',display:'block'}}>{t.title}</b>
          <small style={{color:'#c2410c',fontSize:'11px'}}>{t.project} · {t.due<today?'Overdue since '+t.due:'Due today'}</small>
         </div>
        </div>
        <button className="text-btn" onClick={()=>onOpen('tasks')} style={{fontSize:'12px',color:'#746791'}}>
         <ArrowUpRight size={15}/>
        </button>
       </div>
      ))}

      {!urgentTasks.length&&(
       <div style={{padding:'20px',textAlign:'center',background:'#f9fafb',borderRadius:'10px',border:'1px dashed #e5e7eb'}}>
        <CheckCircle2 size={24} style={{color:'#15803d',margin:'0 auto 6px auto'}}/>
        <p style={{margin:0,fontSize:'13px',color:'#525251'}}>No overdue or urgent tasks today! Good momentum.</p>
       </div>
      )}

      {futureTasks.map(t=>(
       <div
        key={t.id}
        style={{
         display:'flex',
         alignItems:'center',
         justifyContent:'space-between',
         padding:'10px 14px',
         borderRadius:'10px',
         background:'#ffffff',
         border:'1px solid #f3f4f6'
        }}
       >
        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
         <input
          type="checkbox"
          checked={false}
          onChange={()=>onTaskChange?.(t.projectId,t.id,true)}
          style={{accentColor:'#746791',cursor:'pointer',width:'17px',height:'17px'}}
          aria-label={`Mark task ${t.title} done`}
         />
         <div>
          <span style={{fontSize:'13px',color:'#30283b',display:'block'}}>{t.title}</span>
          <small style={{color:'#888',fontSize:'11px'}}>{t.project} · {t.due?'Due '+t.due:'No deadline'}</small>
         </div>
        </div>
        <button className="text-btn" onClick={()=>onOpen('tasks')} style={{fontSize:'12px',color:'#746791'}}>
         <ArrowUpRight size={15}/>
        </button>
       </div>
      ))}
     </div>
    </section>
   </div>

   {/* CRM & Project Progress Infographics Row */}
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(320px, 1fr))',gap:'20px'}}>
    {/* Customer & Sales Pipeline Visualisation */}
    <section className="panel" style={{borderRadius:'16px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee',boxShadow:'0 4px 16px rgba(48,40,59,0.04)'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
      <div>
       <span className="eyebrow" style={{color:'#746791'}}>SALES PIPELINE</span>
       <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>CRM & Opportunities</h3>
      </div>
      <button className="text-btn" onClick={()=>onOpen('crm')} style={{fontSize:'12px',fontWeight:600,color:'#746791'}}>
       Open CRM ↗
      </button>
     </div>

     {/* Funnel Pipeline Visualisation */}
     <div style={{display:'grid',gridTemplateColumns:'repeat(4, 1fr)',gap:'8px',marginBottom:'18px'}}>
      <div style={{background:'#f3f4f6',padding:'12px 10px',borderRadius:'10px',textAlign:'center'}}>
       <span style={{fontSize:'10px',textTransform:'uppercase',fontWeight:700,color:'#6b7280'}}>Leads</span>
       <strong style={{display:'block',fontSize:'18px',color:'#30283b',marginTop:'4px'}}>{newLeads.length}</strong>
      </div>
      <div style={{background:'#fef3c7',padding:'12px 10px',borderRadius:'10px',textAlign:'center'}}>
       <span style={{fontSize:'10px',textTransform:'uppercase',fontWeight:700,color:'#b45309'}}>Qualified</span>
       <strong style={{display:'block',fontSize:'18px',color:'#b45309',marginTop:'4px'}}>{qualifiedLeads.length}</strong>
      </div>
      <div style={{background:'#ede7f5',padding:'12px 10px',borderRadius:'10px',textAlign:'center'}}>
       <span style={{fontSize:'10px',textTransform:'uppercase',fontWeight:700,color:'#746791'}}>Proposal</span>
       <strong style={{display:'block',fontSize:'18px',color:'#746791',marginTop:'4px'}}>{proposals.length}</strong>
      </div>
      <div style={{background:'#dcfce7',padding:'12px 10px',borderRadius:'10px',textAlign:'center'}}>
       <span style={{fontSize:'10px',textTransform:'uppercase',fontWeight:700,color:'#15803d'}}>Won</span>
       <strong style={{display:'block',fontSize:'18px',color:'#15803d',marginTop:'4px'}}>{wonDeals.length}</strong>
      </div>
     </div>

     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 14px',background:'#faf9fc',borderRadius:'10px',fontSize:'13px'}}>
      <span>Total Pipeline Value:</span>
      <b style={{color:'#30283b',fontSize:'15px'}}>{money(totalDealValue)}</b>
     </div>
    </section>

    {/* Project Delivery Progress */}
    <section className="panel" style={{borderRadius:'16px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee',boxShadow:'0 4px 16px rgba(48,40,59,0.04)'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
      <div>
       <span className="eyebrow" style={{color:'#1d4ed8'}}>PROJECT DELIVERY</span>
       <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>Active Workspaces</h3>
      </div>
      <button className="text-btn" onClick={()=>onOpen('projects')} style={{fontSize:'12px',fontWeight:600,color:'#746791'}}>
       Manage projects ↗
      </button>
     </div>

     <div style={{display:'flex',flexDirection:'column',gap:'14px'}}>
      {projectProgress.map(p=>(
       <div key={p.id} style={{display:'flex',flexDirection:'column',gap:'6px'}}>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:'13px'}}>
         <b style={{color:'#30283b'}}>{p.title}</b>
         <span style={{color:'#746791',fontWeight:700}}>{p.pct}%</span>
        </div>
        <div style={{height:'8px',borderRadius:'4px',background:'#ede7f5',overflow:'hidden'}}>
         <div style={{width:p.pct+'%',height:'100%',background:'linear-gradient(90deg, #746791, #bca9d6)',borderRadius:'4px'}}/>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:'11px',color:'#888'}}>
         <span>{p.done} of {p.total} tasks completed</span>
         <span>Due: {p.due||'Open'}</span>
        </div>
       </div>
      ))}

      {!projectProgress.length&&(
       <div style={{padding:'20px',textAlign:'center',background:'#f9fafb',borderRadius:'10px'}}>
        <p style={{margin:0,fontSize:'13px',color:'#525251'}}>No active projects currently in flight.</p>
        <button className="btn small" onClick={()=>onCreate('project')} style={{marginTop:'8px'}}>
         + Start project
        </button>
       </div>
      )}
     </div>
    </section>

    {/* Business Compliance Readiness Infographic */}
    <section className="panel" style={{borderRadius:'16px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee',boxShadow:'0 4px 16px rgba(48,40,59,0.04)'}}>
     <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
      <div>
       <span className="eyebrow" style={{color:'#746791'}}>COMPLIANCE RADAR</span>
       <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>Statutory Readiness</h3>
      </div>
      <button className="text-btn" onClick={()=>onOpen('compliance')} style={{fontSize:'12px',fontWeight:600,color:'#746791'}}>
       Compliance centre ↗
      </button>
     </div>

     <div style={{display:'flex',alignItems:'center',gap:'20px',marginBottom:'14px'}}>
      <div style={{position:'relative',width:'70px',height:'70px',borderRadius:'50%',background:`conic-gradient(#746791 ${compliancePct*3.6}deg, #ede7f5 0deg)`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
       <div style={{width:'54px',height:'54px',borderRadius:'50%',background:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,color:'#30283b',fontSize:'16px'}}>
        {compliancePct}%
       </div>
      </div>
      <div>
       <strong style={{fontSize:'14px',color:'#30283b',display:'block'}}>
        {complianceDone} of {complianceTotal} records have a linked file
       </strong>
       <p style={{fontSize:'12px',color:'#525251',margin:'4px 0 0 0'}}>
        {complianceTotal-complianceDone>0?`${complianceTotal-complianceDone} items need documents.`:'All listed items have linked files; check their current validity.'}
       </p>
      </div>
     </div>

     <button className="btn small" onClick={()=>onOpen('compliance')} style={{width:'100%',justifyContent:'center',background:'#ede7f5',borderColor:'#d8cee8',color:'#30283b'}}>
      Open Compliance Checklist <ArrowUpRight size={14}/>
     </button>
    </section>
   </div>

   {/* Upcoming Events Date Strip */}
   <section className="panel" style={{borderRadius:'16px',padding:'20px 24px',background:'#faf9fc',border:'1px solid #eae5f1'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px'}}>
     <span style={{fontSize:'12px',fontWeight:700,color:'#746791',textTransform:'uppercase',letterSpacing:'0.5px'}}>
      Upcoming Business Deadlines & Events
     </span>
     <small style={{color:'#888',fontSize:'12px'}}>Next 30 days</small>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))',gap:'12px'}}>
     {upcomingEvents.map(evt=>(
      <div key={evt.id} style={{padding:'12px 14px',borderRadius:'10px',background:'#fff',border:'1px solid #eae6f0',borderLeft:'4px solid '+evt.color}}>
       <span style={{fontSize:'10px',fontWeight:700,color:evt.color,textTransform:'uppercase'}}>{evt.kind}</span>
       <b style={{display:'block',fontSize:'13px',color:'#30283b',marginTop:'2px'}}>{evt.title}</b>
       <small style={{display:'block',color:'#888',fontSize:'11px',marginTop:'4px'}}>
        <CalendarDays size={11} style={{verticalAlign:'middle',marginRight:'4px'}}/>
        {evt.date} · {evt.sub}
       </small>
      </div>
     ))}
     {!upcomingEvents.length&&(
      <div style={{color:'#888',fontSize:'13px',padding:'8px 0'}}>No scheduled deadlines in the next 30 days.</div>
     )}
    </div>
   </section>

   {/* Connected SIMA Support Row */}
   <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
    <div>
     <span className="eyebrow" style={{color:'#746791'}}>A TEAM IN YOUR CORNER</span>
     <h2 style={{fontSize:'22px',color:'#30283b',margin:'2px 0'}}>Your work with SIMA.</h2>
    </div>
    <button className="text-btn" onClick={()=>onOpen('desk')}>Open SIMA Desk ↗</button>
   </div>

   <div className="overview-support-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))',gap:'20px'}}>
    <section className="summary-photo" style={{borderRadius:'14px',overflow:'hidden',position:'relative'}}>
     <img src="/assets/business-team.jpg" alt="Business team discussing a plan" loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
     <div style={{position:'absolute',bottom:0,left:0,right:0,padding:'20px',background:'linear-gradient(to top, rgba(48,40,59,0.95), transparent)',color:'#fff'}}>
      <span style={{fontSize:'10px',letterSpacing:'1px',fontWeight:700,color:'#d8f56a',textTransform:'uppercase'}}>SMALL STEPS. SHARED PROGRESS.</span>
      <h3 style={{fontSize:'20px',color:'#fff',margin:'4px 0 0 0'}}>Big thinking.<br/>A human touch.</h3>
     </div>
    </section>

    <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e0d8ee'}}>
     <div className="summary-number" style={{fontSize:'32px',fontWeight:800,color:'#746791'}}>
      {data.clientProjects.filter(j=>['client','approval'].includes(j.waiting)).length}
      <span style={{fontSize:'14px',fontWeight:500,color:'#525251',marginLeft:'8px'}}>projects need your input</span>
     </div>
     <div style={{margin:'14px 0',display:'flex',flexDirection:'column',gap:'8px'}}>
      {data.clientProjects.slice(0,2).map(j=>(
       <button className="activity-row" key={j.id} onClick={()=>onOpen('projects','Sima projects')} style={{padding:'10px 12px',borderRadius:'8px',background:'#faf9fc'}}>
        <span>
         <b>{j.title}</b>
         <small>Waiting on {j.waiting} · {j.nextUpdate||'Next update pending'}</small>
        </span>
        <ArrowUpRight size={16}/>
       </button>
      ))}
      {!data.clientProjects.length&&(
       <p style={{fontSize:'13px',color:'#6b7280'}}>Start with a brief. Your SIMA team, project updates and handovers will appear here.</p>
      )}
     </div>
     <button className="btn primary" onClick={()=>onOpen('desk')} style={{width:'100%',justifyContent:'center'}}>
      Talk to SIMA <ArrowUpRight size={16}/>
     </button>
    </section>
   </div>
  </div>
 );
}
