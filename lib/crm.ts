import {z} from 'zod';
import type {Workspace} from './workspace.ts';
import {invoiceAmounts,type InvoiceDetails} from './business-suite.ts';
export const crmStages=['New lead','Contacted','Qualified','Proposal','Won','Lost'] as const;
export const crmDealSchema=z.object({sourceRef:z.string().max(100).optional(),id:z.string().min(1).max(100),title:z.string().trim().min(1).max(200),contactId:z.string().max(100).default(''),stage:z.enum(crmStages).default('New lead'),value:z.number().min(0).max(1e12).default(0),source:z.string().max(200).default(''),nextFollowUp:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).default(''),projectId:z.string().max(100).default(''),quoteId:z.string().max(100).default(''),notes:z.string().max(4000).default(''),createdAt:z.string().max(40),activities:z.array(z.object({id:z.string().max(100),kind:z.enum(['Note','Call','Email','Meeting','Stage change']),body:z.string().min(1).max(2000),at:z.string().max(40)})).max(200).default([])});
export type CrmDeal=z.infer<typeof crmDealSchema>;
export const crmPipelineStages=[
 {key:'New lead',label:'New'},{key:'Contacted',label:'Contacted'},{key:'Proposal',label:'Quoted'},
 {key:'Won',label:'Won'},{key:'Lost',label:'Lost'},
] as const;
export function crmPipelineStage(stage:CrmDeal['stage']){return stage==='Qualified'?'Contacted':stage;}
export function crmStageLabel(stage:CrmDeal['stage']){return crmPipelineStages.find(item=>item.key===crmPipelineStage(stage))?.label||stage;}

export function crmSummary(deals:CrmDeal[]){const closed=deals.filter(d=>['Won','Lost'].includes(d.stage));return {open:deals.filter(d=>!['Won','Lost'].includes(d.stage)).length,pipeline:deals.filter(d=>!['Won','Lost'].includes(d.stage)).reduce((n,d)=>n+d.value,0),won:deals.filter(d=>d.stage==='Won').reduce((n,d)=>n+d.value,0),winRate:closed.length?Math.round(closed.filter(d=>d.stage==='Won').length/closed.length*100):null};}
export function crmFollowUp(data:Workspace,deal:CrmDeal):Workspace{
 if(data.jobs.some(j=>j.tasks.some(t=>t.source?.category==='crm'&&t.source.id===deal.id&&!t.done)))return data;
 const jobs=data.jobs.map(j=>({...j,tasks:[...j.tasks]}));let project=jobs.find(j=>j.id===deal.projectId)||jobs.find(j=>j.id==='sima-crm-follow-ups');
 if(!project){if(jobs.length>=500)throw Error('Project limit reached.');project={id:'sima-crm-follow-ups',title:'CRM follow-ups',quoteId:'',customerId:'',status:'planned',tasks:[],createdAt:new Date().toISOString(),brief:'Actions linked to your customer pipeline.',due:'',deliverables:[]};jobs.push(project);}
 if(project.tasks.length>=50)throw Error('This project has reached its task limit.');
 project.tasks.push({id:crypto.randomUUID(),title:('Follow up: '+deal.title).slice(0,240),done:false,stage:'todo',priority:'medium',due:deal.nextFollowUp,start:'',assignee:'',source:{category:'crm',id:deal.id,view:'crm',rule:'crm-follow-up'}});
 return {...data,jobs};
}

// Drafts may have an empty title; persistence still uses the strict deal schema.
export function newCrmDeal(contactId='',title=''):CrmDeal{
 return {...crmDealSchema.parse({id:crypto.randomUUID(),title:'New lead',contactId,createdAt:new Date().toISOString()}),title};
}
/** Link a quote to the one open lead for its customer, or create a distinct lead. Retries do nothing. */
export function linkQuoteToLead(data:Workspace,quote:{id:string;customerId:string;title:string;lines:{quantity:number;rate:number}[];details?:InvoiceDetails},uid:()=>string=()=>crypto.randomUUID(),at=new Date().toISOString()):CrmDeal[]{
 const deals=data.crmDeals||[];
 if(!quote.customerId||deals.some(deal=>deal.quoteId===quote.id))return deals;
 const value=invoiceAmounts(quote.lines,quote.details).total;
 const unlinked=deals.filter(deal=>deal.contactId===quote.customerId&&!deal.quoteId&&!['Won','Lost'].includes(deal.stage));
 if(unlinked.length===1)return deals.map(deal=>deal.id===unlinked[0].id?{...deal,quoteId:quote.id,stage:'Proposal' as const,value}:deal);
 if(deals.length>=500)throw Error('The sales pipeline has reached its lead limit.');
 const customer=data.contacts.find(item=>item.id===quote.customerId);
 const title=(quote.title.trim()||'Quotation for '+(customer?.company||customer?.name||'customer')).slice(0,200);
 return [...deals,crmDealSchema.parse({id:uid(),title,contactId:quote.customerId,quoteId:quote.id,source:'Quotation',stage:'Proposal',value,createdAt:at})];
}
