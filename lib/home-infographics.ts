import {crmPipelineStages,crmPipelineStage} from './crm.ts';
import {formatDate} from './format.ts';
import type {CashDelay} from './cash-planning.ts';
import {invoiceAmounts} from './business-suite.ts';
import type {Workspace} from './workspace.ts';

const day=(value:string)=>value.slice(0,10);
const dayNumber=(value:string)=>Math.floor(Date.parse(day(value)+'T12:00:00Z')/86400000);
export const displayDay=formatDate;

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

export function cashForecast(data:Workspace,today:string,days:30|60|90,delay:CashDelay=0){
 const start=dayNumber(today),events=new Map<number,{income:number;outgoings:number;customer:string;largest:number}>();
 const at=(number:number)=>{let value=events.get(number);if(!value){value={income:0,outgoings:0,customer:'',largest:0};events.set(number,value)}return value};
 for(const item of data.invoices){
  if(item.status==='draft'||item.status==='paid'||item.details?.voided||!item.dueDate)continue;
  const amount=invoiceAmounts(item.lines,item.details).balance,n=dayNumber(item.dueDate)+delay;
  if(amount<=0||n<start||n>start+days)continue;
  const record=at(n);record.income+=amount;
  if(amount>record.largest){record.largest=amount;record.customer=data.contacts.find(contact=>contact.id===item.customerId)?.company||item.customerSnapshot?.company||item.title}
 }
 for(const item of data.operatingRecords||[]){
  if(item.kind!=='expense'||item.status==='archived'||!item.date)continue;
  const n=dayNumber(item.date);if(n<start||n>start+days)continue;at(n).outgoings+=item.amount;
 }
 const opening=data.cashPlanning?.opening;
 const openingDay=opening?dayNumber(opening.date):NaN;
 for(let n=start;n<=start+days;n++){
  const date=new Date(n*86400000+43200000);
  const lastDay=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  for(const commitment of data.cashPlanning?.recurring||[]){
   if(date.getUTCDate()!==Math.min(commitment.day,lastDay))continue;
   const recorded=(data.operatingRecords||[]).some(expense=>expense.kind==='expense'&&expense.status!=='archived'&&dayNumber(expense.date)===n&&expense.title.trim().toLowerCase()===commitment.name.toLowerCase()&&expense.amount===commitment.amount);
   if(!recorded)at(n).outgoings+=commitment.amount;
  }
 }
 let base=0;
 if(opening&&openingDay<start){
  const afterOpening=(value:string)=>dayNumber(value)>openingDay&&dayNumber(value)<start;
  base=opening.amount+data.invoices.reduce((sum,item)=>{
   const payments=item.details?.payments||[];
   if(item.details?.voided)return sum;
   if(!payments.length&&item.status==='paid'&&afterOpening(item.paidAt))return sum+invoiceAmounts(item.lines,item.details).total;
   return sum+payments.filter(payment=>afterOpening(payment.date)).reduce((amount,payment)=>amount+payment.amount,0);
  },0)-(data.operatingRecords||[]).filter(item=>item.kind==='expense'&&item.status==='completed'&&afterOpening(item.date)).reduce((sum,item)=>sum+item.amount,0);
 }
 let income=0,outgoings=0;
 return Array.from({length:days+1},(_,index)=>{const n=start+index,event=events.get(n);if(opening&&n===openingDay)base=opening.amount-income+outgoings;income+=event?.income||0;outgoings+=event?.outgoings||0;return {date:new Date(n*86400000+43200000).toISOString().slice(0,10),income,outgoings,net:base+income-outgoings,customer:event?.customer||'',largest:event?.largest||0}});
}

export function pipelineStages(data:Workspace){
 const stages=crmPipelineStages.map(item=>({...item,count:0,value:0}));
 for(const deal of data.crmDeals||[]){const stage=stages.find(item=>item.key===crmPipelineStage(deal.stage));if(stage){stage.count++;stage.value+=deal.value}}
 return stages;
}
