import {invoiceAmounts} from './business-suite.ts';
import type {Workspace} from './workspace.ts';

const day=(value:string)=>value.slice(0,10);
const dayNumber=(value:string)=>Math.floor(Date.parse(day(value)+'T12:00:00Z')/86400000);
export const displayDay=(value:string)=>new Date(day(value)+'T12:00:00Z').toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

export function invoiceAgeBucket(dueDate:string,today:string){
 const late=dueDate?dayNumber(today)-dayNumber(dueDate):0;
 return late<=0?0:late<=30?1:late<=60?2:3;
}

export function invoiceAgeing(data:Workspace,today:string){
 const buckets=[{label:'Not yet due',days:'future',amount:0,count:0},{label:'1–30 days late',days:'1-30',amount:0,count:0},{label:'31–60 days late',days:'31-60',amount:0,count:0},{label:'61+ days late',days:'61+',amount:0,count:0}];
 for(const item of data.invoices){
  if(item.status==='draft'||item.status==='paid'||item.details?.voided)continue;
  const amount=invoiceAmounts(item.lines,item.details).balance;
  if(amount<=0)continue;
  const bucket=buckets[invoiceAgeBucket(item.dueDate,today)];bucket.amount+=amount;bucket.count++;
 }
 return buckets;
}

export function cashForecast(data:Workspace,today:string,days:30|60|90){
 const start=dayNumber(today),events=new Map<number,{income:number;outgoings:number;customer:string;largest:number}>();
 const at=(number:number)=>{let value=events.get(number);if(!value){value={income:0,outgoings:0,customer:'',largest:0};events.set(number,value)}return value};
 for(const item of data.invoices){
  if(item.status==='draft'||item.status==='paid'||item.details?.voided||!item.dueDate)continue;
  const amount=invoiceAmounts(item.lines,item.details).balance,n=dayNumber(item.dueDate);
  if(amount<=0||n<start||n>start+days)continue;
  const record=at(n);record.income+=amount;
  if(amount>record.largest){record.largest=amount;record.customer=data.contacts.find(contact=>contact.id===item.customerId)?.company||item.customerSnapshot?.company||item.title}
 }
 for(const item of data.operatingRecords||[]){
  if(item.kind!=='expense'||item.status==='archived'||!item.date)continue;
  const n=dayNumber(item.date);if(n<start||n>start+days)continue;at(n).outgoings+=item.amount;
 }
 let income=0,outgoings=0;
 return Array.from({length:days+1},(_,index)=>{const n=start+index,event=events.get(n);income+=event?.income||0;outgoings+=event?.outgoings||0;return {date:new Date(n*86400000+43200000).toISOString().slice(0,10),income,outgoings,net:income-outgoings,customer:event?.customer||'',largest:event?.largest||0}});
}

export function pipelineStages(data:Workspace){
 const stages=[{label:'New',key:'New lead',count:0,value:0},{label:'Contacted',key:'Contacted',count:0,value:0},{label:'Quoted',key:'Proposal',count:0,value:0},{label:'Won',key:'Won',count:0,value:0}];
 for(const deal of data.crmDeals||[]){const stage=stages[deal.stage==='New lead'?0:deal.stage==='Contacted'||deal.stage==='Qualified'?1:deal.stage==='Proposal'?2:deal.stage==='Won'?3:-1];if(stage){stage.count++;stage.value+=deal.value}}
 return stages;
}
