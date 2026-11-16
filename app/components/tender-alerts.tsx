'use client';
import {useEffect,useState} from 'react';
import type {Workspace} from '../lib/workspace';
import type {TenderFeed} from '../lib/tender-feed';
import {defaultTenderKeywords,isOpenTender,matchTender,tenderDeadline} from '../lib/tenders';
export function TenderAlerts({data,onOpen}:{data:Workspace;onOpen:(view:string,tab?:string)=>void}){
 const [feed,setFeed]=useState<TenderFeed|null>(null);
 useEffect(()=>{fetch('/api/tenders').then(r=>r.ok?r.json():null).then(v=>setFeed(v as TenderFeed|null)).catch(()=>{});},[]);
 if(!data.tenderPreferences.alertsEnabled)return null;
 const preferences=data.tenderPreferences;
 const matches=(feed?.notices||[]).filter(n=>isOpenTender(n)&&(!preferences.lastSeenAt||n.publishedAt>preferences.lastSeenAt)&&matchTender(n,preferences.keywords||defaultTenderKeywords(data),preferences.province).matches);
 const deadlines=data.tenderApplications.filter(a=>!['Submitted','Awarded','Unsuccessful','Withdrawn'].includes(a.status)&&a.notice.closesAt&&Date.parse(a.notice.closesAt)-Date.now()<7*86400000);
 return <section className="panel form-panel"><span className="eyebrow">TENDER NOTIFIER</span><h3>{matches.length} new matching tenders · {deadlines.length} applications need attention</h3>{matches.slice(0,3).map(n=><div className="activity-row" key={n.id}><span><b>{n.title}</b><small>{n.buyer} · closes {tenderDeadline(n.closesAt)}</small></span></div>)}{deadlines.map(a=><div className="activity-row" key={a.id}><span><b>{a.notice.title}</b><small>{Date.parse(a.notice.closesAt)<Date.now()?'Overdue':'Closing soon'} · {tenderDeadline(a.notice.closesAt)} · {a.status}</small></span></div>)}<button className="btn" onClick={()=>onOpen('growth','Tender Notifier')}>Open Tender Notifier ↗</button></section>;
}
