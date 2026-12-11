'use client';
import {useState} from 'react';
import {Bell,ChartNoAxesCombined,UsersRound} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {CrmWorkspace} from './crm-workspace';
import {LeadsNotifier} from './leads-notifier';
import {SalesIntelligence} from './business-expansion';
import {visibleLeadUnreadCount} from '../lib/lead-notifier';

type Props={data:Workspace;save:(next:Workspace)=>Promise<boolean>;readOnly:boolean;onOpen:(view:string,tab?:string)=>void;onCreateDocument:(kind:'quote'|'invoice',customerId:string)=>void;onAddCustomer:()=>void;onEditCustomer:(id:string)=>void};

export function SalesLeadsHub({data,save,readOnly,onOpen,onCreateDocument,onAddCustomer,onEditCustomer}:Props){
 const [tab,setTab]=useState<'pipeline'|'discover'|'insights'>(()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).has('stage')?'pipeline':'discover');
 const openLeads=(data.crmDeals||[]).filter(deal=>!['Won','Lost'].includes(deal.stage)).length;
 const unread=visibleLeadUnreadCount(data.leadNotifier);
 return <div className="sales-leads-hub">
  <section className="panel sales-leads-heading"><div><span className="eyebrow">SALES</span><h2>Leads</h2><p>{openLeads} open in your pipeline · {unread} new public matches to review.</p></div></section>
  <div className="view-tabs" role="tablist" aria-label="Leads views">
   <button type="button" role="tab" aria-selected={tab==='discover'} className={tab==='discover'?'active':''} onClick={()=>setTab('discover')}><Bell size={16}/>Find leads{unread>0&&<span className="lead-tab-count">{unread}</span>}</button>
   <button type="button" role="tab" aria-selected={tab==='pipeline'} className={tab==='pipeline'?'active':''} onClick={()=>setTab('pipeline')}><UsersRound size={16}/>Leads &amp; customers</button>
   <button type="button" role="tab" aria-selected={tab==='insights'} className={tab==='insights'?'active':''} onClick={()=>setTab('insights')}><ChartNoAxesCombined size={16}/>Insights</button>
  </div>
  {tab==='pipeline'&&<CrmWorkspace data={data} save={save} readOnly={readOnly} onOpen={onOpen} onCreateDocument={onCreateDocument} onAddCustomer={onAddCustomer} onEditCustomer={onEditCustomer}/>}
  {tab==='discover'&&<LeadsNotifier data={data} save={save} readOnly={readOnly} onOpen={onOpen} onViewLead={()=>setTab('pipeline')} onCreateProposal={customerId=>onCreateDocument('quote',customerId)}/>}
  {tab==='insights'&&<SalesIntelligence data={data}/>}
 </div>;
}
