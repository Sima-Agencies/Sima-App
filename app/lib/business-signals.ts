import type {Workspace} from './workspace.ts';
import {invoiceAmounts} from './business-suite.ts';
export type Signal={id:string,title:string,detail:string,view:string,sourceId:string,category:'quote'|'invoice'|'compliance'|'domain'|'task'|'approval'|'crm',rule?:string,runKey?:string};
export function businessSignals(data:Workspace,today:string):Signal[]{
 const soon=new Date(today+'T12:00:00Z');soon.setUTCDate(soon.getUTCDate()+30);const horizon=soon.toISOString().slice(0,10);
 const signals:Signal[]=[];
 for(const q of data.quotes)if(q.status==='sent')signals.push({id:'quote:'+q.id,title:'Follow up '+q.number,detail:q.title,view:'finance',sourceId:q.id,category:'quote',rule:'quote-follow-up'});
 for(const i of data.invoices)if(i.status!=='paid'&&i.status!=='draft'&&i.dueDate&&i.dueDate<today&&!i.details?.voided&&invoiceAmounts(i.lines,i.details).balance>0)signals.push({id:'invoice:'+i.id,title:'Overdue invoice '+i.number,detail:i.title+' · due '+i.dueDate,view:'finance',sourceId:i.id,category:'invoice',rule:'invoice-overdue'});
 for(const c of data.compliance)if(c.reviewDate&&c.reviewDate<=horizon)signals.push({id:'compliance:'+c.id,title:'Review '+c.title,detail:'Review date '+c.reviewDate+' · confirm the current document status',view:'compliance',sourceId:c.id,category:'compliance',rule:'compliance-renewal'});
 for(const s of data.services)if(s.renewal&&s.renewal<=horizon)signals.push({id:'domain:'+s.id,title:'Renewal: '+s.name,detail:s.provider+' · '+s.renewal,view:'website',sourceId:s.id,category:'domain',rule:'domain-renewal'});
 for(const deal of data.crmDeals||[])if(!['Won','Lost'].includes(deal.stage)&&deal.nextFollowUp&&deal.nextFollowUp<=today)signals.push({id:'crm:'+deal.id,title:'Follow up: '+deal.title,detail:'Sales follow-up due '+deal.nextFollowUp,view:'crm',sourceId:deal.id,category:'crm',rule:'crm-follow-up',runKey:'crm-follow-up@'+deal.nextFollowUp});
 for(const j of data.jobs)for(const t of j.tasks)if(!t.done&&t.due&&t.due<=today)signals.push({id:'task:'+j.id+':'+t.id,title:t.title,detail:j.title+' · '+(t.due<today?'overdue':'due today'),view:'tasks',sourceId:t.id,category:'task'});
 for(const p of data.clientProjects){
  if(p.waiting!=='approval')continue;
  const proof=[...p.proofs].filter(item=>item.status==='pending').sort((a,b)=>b.version-a.version)[0];
  if(proof)signals.push({id:'approval:'+p.id+':'+proof.id,title:'Review '+proof.title,detail:p.title+' · version '+proof.version+' is waiting for review',view:'projects',sourceId:p.id,category:'approval',rule:'approval-follow-up',runKey:'approval-follow-up@'+proof.id.slice(0,40)+'@v'+proof.version});
 }
 return signals;
}
// Only internal tasks are created. No external messages, submissions or payments.
export function applyInternalAutomations(data:Workspace,today:string,at:string,uid:()=>string):Workspace{
 const settings=data.automationSettings;if(!settings?.enabled.length)return data;
 const signals=businessSignals(data,today).filter(s=>s.rule&&settings.enabled.includes(s.rule as typeof settings.enabled[number]));
 const known=new Set(data.jobs.flatMap(j=>j.tasks.map(t=>t.source?`${t.source.rule}:${t.source.id}`:'')));
 const pending=signals.filter(s=>!known.has(`${s.runKey||s.rule}:${s.sourceId}`));if(!pending.length)return data;
 const jobs=data.jobs.map(j=>({...j,tasks:[...j.tasks]}));let project=jobs.find(j=>j.id==='sima-automation-actions');
 if(!project){if(jobs.length>=500)return data;project={id:'sima-automation-actions',title:'Business follow-ups',quoteId:'',customerId:'',status:'planned',tasks:[],createdAt:at,brief:'Source-linked internal reminders. Review the source before taking action.',due:'',deliverables:[]};jobs.push(project);}
 const history=[...settings.history];
 for(const s of pending.slice(0,50-project.tasks.length)){
  project.tasks.push({id:uid(),title:s.title.slice(0,240),done:false,assignee:'',start:today,due:today,stage:'todo',priority:'medium',source:{category:s.category as 'quote'|'invoice'|'compliance'|'domain'|'crm'|'approval',id:s.sourceId,view:s.view as 'finance'|'compliance'|'website'|'crm'|'projects',rule:s.runKey||s.rule!}});
  history.push({id:uid(),at,message:'Created internal task: '+s.title,sourceId:s.sourceId});
 }
 return {...data,jobs,automationSettings:{...settings,history:history.slice(-500)}};
}
