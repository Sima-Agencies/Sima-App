'use client';
import {ArrowRight,BriefcaseBusiness,FilePlus2,Palette,Store,Gavel} from 'lucide-react';

const areas={
 create:{eyebrow:'CREATE',title:'Make it yours.',description:'Start with a useful design. Your saved brand details follow you through each step.',image:'/assets/creative-work.jpg',icon:Palette,action:'Explore designs',next:'Files & assets',target:['create','Graphics'],other:['assets','All uploads']},
 finance:{eyebrow:'FINANCE',title:'Know what is moving.',description:'See the money coming in, what is still due and the next document to prepare.',image:'/assets/business-workspace.jpg',icon:FilePlus2,action:'New invoice',next:'Quotations',target:['create','Invoices'],other:['create','Quotations']},
 crm:{eyebrow:'SALES',title:'Turn interest into customers.',description:'Find a potential customer, start a conversation and keep the quote and follow-up connected.',image:'/assets/business-team.jpg',icon:Store,action:'Find leads',next:'Point of sale',target:['crm','Leads'],other:['crm','Point of sale']},
 operations:{eyebrow:'WORK',title:'Keep the work moving.',description:'A job card brings the customer, tasks, dates and deliverables into one place.',image:'/assets/creative-work.jpg',icon:BriefcaseBusiness,action:'Open job cards',next:'Email reader',target:['jobs'],other:['operations','Email summaries']},
 growth:{eyebrow:'TENDERS',title:'Find your next opportunity.',description:'Follow relevant notices, prepare a bid and find support at the right moment.',image:'/assets/digital-support.jpg',icon:Gavel,action:'Browse tenders',next:'Support organisations',target:['growth','Tenders'],other:['growth','Opportunities']}
} as const;

export function Base44AreaIntro({area,onOpen,onNewInvoice}:{area:keyof typeof areas,onOpen:(view:string,tab?:string)=>void,onNewInvoice:()=>void}){
 const item=areas[area],Icon=item.icon;
 const open=(target:readonly string[])=>onOpen(target[0],target[1]);
 return <section className={'b44-area-intro b44-area-'+area} aria-label={item.eyebrow+' introduction'}>
  <div className="b44-area-copy"><span className="eyebrow"><Icon size={15}/>{item.eyebrow}</span><h1>{item.title}</h1><p>{item.description}</p><div className="b44-area-actions"><button className="btn lime" onClick={()=>area==='finance'?onNewInvoice():open(item.target)}>{item.action}<ArrowRight size={15}/></button><button className="btn ghost" onClick={()=>open(item.other)}>{item.next}<ArrowRight size={15}/></button></div></div>
  <div className="b44-area-photo" style={{backgroundImage:`linear-gradient(90deg,#513b68 0%,#513b68e9 13%,#513b6866 52%,#513b6815 100%),url('${item.image}')`}} aria-hidden="true"/>
 </section>;
}
