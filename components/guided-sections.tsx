'use client';
import {ArrowLeft,ArrowRight} from 'lucide-react';

export const guidedSections:Record<string,{label:string,description:string}[]>={
 finance:[
  {label:'Overview',description:'Understand the money coming in and going out.'},
  {label:'Invoices',description:'Find saved invoices, record payments and send receipts.'},
  {label:'Quotations',description:'Prepare a price and move accepted work forward.'},
  {label:'Scan documents',description:'Capture a receipt, supplier invoice or payment proof.'},
  {label:'Products & stock',description:'Set up the items you sell and track stock.'},
  {label:'Banking',description:'Review imported transactions and match payments.'},
  {label:'Tax filings',description:'Prepare a period, track evidence and record a confirmed SARS filing.'},
  {label:'Expenses & purchases',description:'Keep purchases and other financial records together.'},
  {label:'Analysis & pricing',description:'Review receivables or work out a selling price.'}
 ],
 crm:[
  {label:'Point of sale',description:'Record a sale and prepare a receipt.'},
  {label:'Leads',description:'Review your pipeline, find potential customers and prepare a proposal.'},
  {label:'Customers',description:'Find every customer saved from sales, quotations and invoices.'},
  {label:'Enquiries',description:'Capture new interest through a shareable form.'},
  {label:'Marketing campaigns',description:'Prepare a message and plan the follow-up.'}
 ],
 operations:[
  {label:'Team & HR',description:'Organise the people behind your work.'},
  {label:'Sign documents',description:'Review and record an electronic acknowledgement.'},
  {label:'Email summaries',description:'Turn one email into a reviewed next action.'},
  {label:'Daily records',description:'Keep meetings and operating notes in one place.'}
 ],
 growth:[
  {label:'Tenders',description:'Find relevant tenders, prepare applications and track closing dates.'},
  {label:'Opportunities',description:'Find relevant support and take the first step.'},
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
 return <section className="guided-sections compact-guided b44-guided" aria-label={area+' activities'}>
  <div className="b44-guided-main"><div className="guided-purpose"><span className="eyebrow">{area==='growth'?'TENDERS':area==='operations'?'WORK':area.toUpperCase()} · {current+1} OF {steps.length}</span><h2>{step.label}</h2><p>{step.description}</p></div><div className="guided-controls"><button type="button" className="icon-button" aria-label="Previous activity" disabled={current===0} onClick={()=>onSelect(steps[current-1].label)}><ArrowLeft size={18}/></button><button type="button" className="btn small" disabled={current===steps.length-1} onClick={()=>onSelect(steps[current+1].label)}>Next<ArrowRight size={16}/></button></div></div>
  <div className="b44-guided-steps" role="tablist" aria-label="Choose an activity">{steps.map((item,index)=><button type="button" role="tab" aria-selected={index===current} className={index===current?'active':''} key={item.label} onClick={()=>onSelect(item.label)}><span>{index+1}</span>{item.label}</button>)}</div>
 </section>;
}
