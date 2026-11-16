'use client';
import {ArrowLeft,ArrowRight,CheckCircle2} from 'lucide-react';

export const guidedSections:Record<string,{label:string,description:string}[]>={
 finance:[
  {label:'Overview',description:'Understand the money coming in and going out.'},
  {label:'Scan documents',description:'Capture a receipt, supplier invoice or payment proof.'},
  {label:'Products & stock',description:'Set up the items you sell and track stock.'},
  {label:'Point of sale',description:'Record a sale and prepare a receipt.'},
  {label:'Bank review',description:'Review imported transactions and match payments.'},
  {label:'Tax filings',description:'Prepare a period, track evidence and record a confirmed SARS filing.'},
  {label:'Expenses & purchases',description:'Keep purchases and other financial records together.'}
 ],
 crm:[
  {label:'Pipeline',description:'See customers, leads and the next conversation.'},
  {label:'Enquiries',description:'Capture new interest through a shareable form.'},
  {label:'Sales insights',description:'See which leads and customers are moving.'},
  {label:'Marketing campaigns',description:'Prepare a message and plan the follow-up.'}
 ],
 operations:[
  {label:'Team & HR',description:'Organise the people behind your work.'},
  {label:'Sign documents',description:'Review and record an electronic acknowledgement.'},
  {label:'Email summaries',description:'Turn one email into a reviewed next action.'},
  {label:'Daily records',description:'Keep meetings and operating notes in one place.'}
 ],
 growth:[
  {label:'Tender Notifier',description:'Find relevant tenders, prepare applications and track closing dates.'},
  {label:'Opportunities',description:'Find relevant support and take the first step.'},
  {label:'Market questions',description:'Explore customer questions and content ideas.'},
  {label:'Saved opportunities',description:'Track the applications and leads you are pursuing.'}
 ],
 compliance:[
  {label:'Readiness',description:'See what is recorded, missing and due for review.'},
  {label:'Business data imports',description:'Bring in records you can review and reuse.'}
 ],
 website:[
  {label:'Overview',description:'Keep your website, domain and hosting in view.'},
  {label:'Search & maps',description:'Improve how customers find your business.'},
  {label:'Support',description:'Ask for help with your website or domain.'},
  {label:'Digital services',description:'Track providers, accounts and renewals.'}
 ]
};

export function GuidedSections({area,selected,onSelect}:{area:string,selected:string,onSelect:(tab:string)=>void}){
 const steps=guidedSections[area];if(!steps)return null;
 const current=Math.max(0,steps.findIndex(x=>x.label===selected));const step=steps[current];
 return <section className="guided-sections" aria-label={area+' steps'}><div className="guided-heading"><div><span className="eyebrow">YOUR NEXT STEP · {String(current+1).padStart(2,'0')} / {String(steps.length).padStart(2,'0')}</span><h2>{step.label}</h2><p>{step.description}</p></div><span className="guided-progress" aria-label={`${current+1} of ${steps.length} sections`}><CheckCircle2 size={17}/>{current+1} of {steps.length}</span></div><nav className="guided-step-list" aria-label="Choose a task">{steps.map((item,i)=><button type="button" key={item.label} className={current===i?'active':''} aria-current={current===i?'step':undefined} onClick={()=>onSelect(item.label)}><span>{String(i+1).padStart(2,'0')}</span>{item.label}</button>)}</nav><div className="guided-mobile-arrows"><button type="button" disabled={current===0} onClick={()=>onSelect(steps[current-1].label)}><ArrowLeft size={15}/>Previous</button><button type="button" disabled={current===steps.length-1} onClick={()=>onSelect(steps[current+1].label)}>Next step<ArrowRight size={15}/></button></div></section>;
}
