import type {Workspace} from './workspace.ts';
import {invoiceAmounts} from './business-suite.ts';
export function financialSummary(data:Workspace){
 const invoices=data.invoices.filter(i=>!i.details?.voided);
 const invoicePaid=invoices.reduce((n,i)=>n+(i.details?invoiceAmounts(i.lines,i.details).paid:i.status==='paid'?invoiceAmounts(i.lines).total:0),0);
 const counterSales=data.posSales.filter(s=>s.paymentStatus==='received').reduce((n,s)=>n+s.items.reduce((sum,item)=>sum+item.total,0),0);
 const paid=invoicePaid+counterSales+(data.operatingRecords||[]).filter(r=>r.kind==='income'&&r.status==='completed').reduce((n,r)=>n+r.amount,0);
 const outstanding=invoices.filter(i=>i.status!=='draft'&&i.status!=='paid').reduce((n,i)=>n+invoiceAmounts(i.lines,i.details).balance,0);
 const expenses=(data.operatingRecords||[]).filter(r=>r.kind==='expense'&&r.status==='completed').reduce((n,r)=>n+r.amount,0);
 return {paid,outstanding,expenses,net:paid-expenses};
}
export function priceFromMargin(cost:number,margin:number){
 if(!Number.isFinite(cost)||cost<0||!Number.isFinite(margin)||margin<0||margin>=100)throw Error('Use a non-negative cost and a margin below 100%.');
 const price=Math.round(cost/(1-margin/100)*100)/100;
 return {price,profit:Math.round((price-cost)*100)/100};
}
export function taskFromRecord(data:Workspace,id:string,uid:()=>string,at:string):Workspace{
 const record=data.operatingRecords?.find(r=>r.id===id);if(!record)throw Error('Record not found.');
 if(data.jobs.some(j=>j.tasks.some(t=>t.source?.rule==='record-action'&&t.source.id===id)))return data;
 const jobs=data.jobs.map(j=>({...j,tasks:[...j.tasks]}));let job=jobs.find(j=>j.id===record.projectId);
 if(!job){job=jobs.find(j=>j.id==='sima-record-actions');if(!job){if(jobs.length>=500)throw Error('Project limit reached.');job={id:'sima-record-actions',title:'Business action items',quoteId:'',customerId:'',status:'planned',tasks:[],createdAt:at,brief:'Tasks linked to business records.',due:'',deliverables:[]};jobs.push(job);}}
 if(job.tasks.length>=50)throw Error('This project has reached its task limit.');
 job.tasks.push({id:uid(),title:record.title,done:false,assignee:'',start:'',due:record.date,stage:'todo',priority:'medium',source:{category:'record',id,view:record.kind==='opportunity'?'growth':'operations',rule:'record-action'}});
 return {...data,jobs};
}
