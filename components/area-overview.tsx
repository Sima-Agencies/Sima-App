'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {coreNavigation,type CoreArea,type WorkspaceView} from '../lib/workspace-navigation';
import {pipelineStages} from '../lib/home-infographics';
import {formatDate,formatMoney} from '../lib/format';

type Metric = {label:string; value:number|string; view:WorkspaceView; tab?:string};
type Attention = Metric & {id:string};
type Area = Exclude<CoreArea,'home'|'finance'>;
const images:Record<Area,string> = {
 sales:'bakery.jpg',operations:'team.jpg',grow:'johannesburg.jpg',create:'creative-work.jpg',profile:'workspace.jpg',
};
export function AreaOverview({area,data,onOpen,onJob}:{area:Area;data:Workspace;onOpen:(view:string,tab?:string)=>void;onJob:(id:string)=>void}){
 const [selection,setSelection]=useState('');
 const group=coreNavigation.find(item=>item.id===area)!;
 const shortcuts=group.items.filter(item=>!('tab' in item)||item.tab!=='Overview');
 const pipeline=pipelineStages(data);
 const active=data.jobs.filter(job=>job.status!=='completed');
 const openTenders=data.tenderApplications.filter(item=>!['Awarded','Unsuccessful','Withdrawn'].includes(item.status));
 const configurations:Record<Area,{metrics:Metric[];attention:Attention[];primary:string}>={
  sales:{primary:'Open leads',metrics:[
   {label:'Open leads',value:(data.crmDeals||[]).filter(item=>!['Won','Lost'].includes(item.stage)).length,view:'crm',tab:'Leads'},
   {label:'Customers',value:data.contacts.length,view:'finance',tab:'Customers'},
   {label:'POS sales',value:data.posSales.length,view:'crm',tab:'Point of sale'},
  ],attention:(data.crmDeals||[]).filter(item=>item.nextFollowUp&&!['Won','Lost'].includes(item.stage)).sort((a,b)=>a.nextFollowUp.localeCompare(b.nextFollowUp)).slice(0,5).map(item=>({id:item.id,label:item.title,value:formatDate(item.nextFollowUp),view:'crm',tab:'Leads'}))},
  operations:{primary:'Open job cards',metrics:[
   {label:'Active jobs',value:active.length,view:'jobs',tab:'Job cards'},
   {label:'Open tasks',value:data.jobs.flatMap(job=>job.tasks).filter(task=>!task.done).length,view:'jobs',tab:'My tasks'},
   {label:'Jobs with dates',value:active.filter(job=>job.due).length,view:'jobs',tab:'Timeline'},
  ],attention:active.filter(job=>job.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,5).map(job=>({id:job.id,label:job.title,value:formatDate(job.due),view:'jobs',tab:'Job cards'}))},
  grow:{primary:'Browse tenders',metrics:[
   {label:'Open applications',value:openTenders.length,view:'growth',tab:'Tenders'},
   {label:'Submitted',value:openTenders.filter(item=>item.status==='Submitted').length,view:'growth',tab:'Tenders'},
   {label:'Verified requirements',value:data.compliance.filter(item=>item.status==='verified').length,view:'compliance'},
  ],attention:openTenders.filter(item=>item.notice.closesAt).sort((a,b)=>a.notice.closesAt.localeCompare(b.notice.closesAt)).slice(0,5).map(item=>({id:item.id,label:item.notice.title,value:formatDate(item.notice.closesAt),view:'growth',tab:'Tenders'}))},
  create:{primary:'Open design templates',metrics:[
   {label:'Creations',value:data.creations.length,view:'assets',tab:'Creations'},
   {label:'Designs',value:data.designs.length,view:'create',tab:'Graphics'},
   {label:'Uploaded assets',value:data.assets.length,view:'assets',tab:'All uploads'},
  ],attention:[]},
  profile:{primary:'Edit business details',metrics:[
   {label:'Business identity',value:data.brand.business||'Add business name',view:'profile',tab:'Business details'},
   {label:'Active offerings',value:data.products.filter(item=>item.active&&!item.customerIds?.length).length,view:'profile',tab:'Business details'},
   {label:'Bookable offerings',value:data.products.filter(item=>item.active&&item.bookable&&!item.customerIds?.length).length,view:'crm',tab:'Bookings'},
  ],attention:[]},
 };
 const {metrics,attention,primary}=configurations[area];
 const first=shortcuts[0], second=shortcuts[1];
 const cover=data.publicProfile.cover||'/assets/new-look/'+images[area];
 const visual=area==='sales'?pipeline.map(stage=>({label:stage.label,value:stage.count,detail:formatMoney(stage.value),view:'crm' as const,tab:'Leads'})):
  metrics.filter((item):item is Metric&{value:number}=>typeof item.value==='number').map(item=>({...item,detail:String(item.value)}));
 const max=Math.max(1,...visual.map(item=>item.value));
 return <section className="area-overview">
  <header className="area-overview-banner">
   <img src={cover} alt=""/>
   <div><h1>{group.label}</h1><p>{'description' in group?group.description:''}</p>
    <div className="button-row">{first&&<button className="btn lime" onClick={()=>onOpen(first.view,'tab' in first?first.tab:undefined)}>{primary}</button>}
    {second&&<button className="btn area-overview-secondary" onClick={()=>onOpen(second.view,'tab' in second?second.tab:undefined)}>{second.label}</button>}</div>
   </div>
  </header>
  <div className="area-overview-metrics">{metrics.map(item=><button key={item.label} className="panel" onClick={()=>onOpen(item.view,item.tab)}><small>{item.label}</small><strong>{item.value}</strong></button>)}</div>
  <div className="area-overview-body">
   <section className="panel form-panel"><h2>{area==='sales'?'Sales pipeline':'At a glance'}</h2>
    {visual.map(item=><button className="area-overview-bar" key={item.label} type="button" onFocus={()=>setSelection(item.label)} onMouseEnter={()=>setSelection(item.label)} onClick={()=>onOpen(item.view,item.tab)}>
     <span>{item.label}</span><strong>{item.value}</strong><i aria-hidden="true"><b style={{width:`${item.value/max*100}%`}}/></i>
     {selection===item.label&&area==='sales'&&<small>{item.detail}</small>}
    </button>)}
   </section>
   <section className="panel form-panel"><h2>Needs attention</h2>{attention.length?attention.map(item=><button key={item.id} className="activity-row" onClick={()=>area==='operations'?onJob(item.id):onOpen(item.view,item.tab)}><span>{item.label}</span><time>{item.value}</time></button>):<p>No dated items to review here.</p>}</section>
  </div>
  <nav className="button-row" aria-label={group.label+' shortcuts'}>{shortcuts.map(item=><button key={item.label} className="btn" onClick={()=>onOpen(item.view,'tab' in item?item.tab:undefined)}>{item.label}</button>)}</nav>
 </section>;
}
