import {lulekaDemo} from './luleka-demo';
import {crmDealSchema} from './crm';
import {productSchema} from './commerce';
import {leadNotifierSchema} from './lead-notifier';
import {tenderApplicationSchema} from './tenders';
export function publicDemoWorkspace(){const data=lulekaDemo();
 const day=(shift:number)=>new Date(Date.now()+shift*86400000).toISOString().slice(0,10);
 const month=(shift:number)=>{const value=new Date();value.setUTCMonth(value.getUTCMonth()+shift);return value.toISOString().slice(0,10)};
 data.contacts.push(
  {id:'demo-customer-3',name:'Sample retailer',company:'Riverside Foods · demo customer',email:'retailer@example.com',phone:''},
  {id:'demo-customer-4',name:'Sample restaurant',company:'Northside Kitchen · demo customer',email:'chef@example.com',phone:''},
  {id:'demo-customer-5',name:'Sample shop owner',company:'Village Grocer · demo customer',email:'shop@example.com',phone:''}
 );
 const sampleInvoice=data.invoices[0];
 data.invoices.push(...[
  {customer:2,total:3200,month:0,paid:0,due:4},
  {customer:3,total:5400,month:0,paid:2100,due:-2},
  {customer:4,total:4200,month:-1,paid:4200,due:-12},
  {customer:1,total:3600,month:-2,paid:3600,due:-35},
  {customer:2,total:2800,month:-4,paid:2800,due:-95}
 ].map((entry,index)=>({...sampleInvoice,id:'demo-invoice-'+(index+2),customerId:data.contacts[entry.customer].id,customerSnapshot:data.contacts[entry.customer],number:'DEMO-INV-'+String(index+2).padStart(3,'0'),title:['Retail produce order','Restaurant produce delivery','Community food supply','Seasonal farm products','Household produce boxes'][index],lines:[{description:'Fictional produce supply',quantity:1,rate:entry.total}],status:entry.paid===entry.total?'paid' as const:'sent' as const,dueDate:day(entry.due),paidAt:entry.paid===entry.total?month(entry.month):'',createdAt:month(entry.month)+'T10:00:00.000Z',details:{...sampleInvoice.details!,issuedAt:month(entry.month)+'T10:00:00.000Z',payments:entry.paid?[{id:'demo-payment-'+(index+2),amount:entry.paid,date:month(entry.month),reference:'Fictional example'}]:[],events:[]}})));
 const sampleJob=data.jobs[0];
 data.jobs.push(...['Farm stall launch','Weekly retailer supply','Market day preparation','Community kitchen order'].map((title,index)=>({...sampleJob,id:'demo-job-'+(index+2),title,customerId:data.contacts[(index+1)%data.contacts.length].id,createdAt:day(-20-index*4)+'T09:00:00.000Z',due:day(5+index*3),status:index===3?'completed' as const:'in_progress' as const,tasks:sampleJob.tasks.map((task,taskIndex)=>({...task,id:`demo-job-${index+2}-task-${taskIndex}`,title:['Confirm order','Prepare stock','Complete delivery'][taskIndex],due:day(index*3+taskIndex-1),done:taskIndex<=index%3,stage:taskIndex<=index%3?'done' as const:'doing' as const}))})));
 data.tenderApplications=[1,3,5,7,12].map((offset,index)=>tenderApplicationSchema.parse({id:'demo-tender-'+index,status:index===1?'Submitted':'Preparing',createdAt:day(-10)+'T09:00:00.000Z',notes:'Fictional tender for layout demonstration only.',notice:{id:'demo-notice-'+index,reference:'DEMO-TENDER-'+(index+1),title:['Fresh produce supply','School nutrition deliveries','Community market services','Event catering supply','Agricultural training'][index]+' · demo',description:'Fictional example; no government notice or bid exists.',buyer:'Fictional demo buyer',province:'Gauteng',publishedAt:day(-10)+'T09:00:00.000Z',closesAt:day(offset)+'T12:00:00.000Z',status:'open',sourceUrl:'',documents:[],eligibility:'Demonstration only.',submission:'No submission is available for a fictional notice.'}}));
 data.products=[
  productSchema.parse({id:'demo-pos-veg',name:'Seasonal vegetable box',unit:'box',price:180,openingStock:24,createdAt:'2026-11-01T09:00:00Z'}),
  productSchema.parse({id:'demo-pos-eggs',name:'Free-range eggs, tray of 30',unit:'tray',price:95,openingStock:15,createdAt:'2026-11-01T09:00:00Z'}),
  productSchema.parse({id:'demo-pos-delivery',name:'Local delivery',unit:'trip',price:150,createdAt:'2026-11-01T09:00:00Z'})
 ];
 data.crmDeals=[{title:'Weekly produce supply',value:7500,stage:'Proposal' as const},{title:'Restaurant introduction',value:3200,stage:'Contacted' as const},{title:'Community vegetable order',value:1800,stage:'Won' as const},{title:'Retail farm boxes',value:5400,stage:'Qualified' as const},{title:'Market day order',value:2600,stage:'New lead' as const}].map((d,i)=>crmDealSchema.parse({id:'public-deal-'+i,...d,contactId:data.contacts[i%data.contacts.length].id,source:'Fictional demonstration',createdAt:day(-20+i)+'T09:00:00Z',nextFollowUp:day(i-2),notes:'Fictional example. No real customer or transaction.'}));
 data.operatingRecords=[...(data.operatingRecords||[]),{id:'public-meeting',kind:'meeting' as const,title:'Launch planning · sample',body:'Review the example campaign and next delivery steps.',amount:0,date:day(2),status:'active' as const,contactId:'',projectId:data.jobs[0]?.id||'',url:'',createdAt:day(-3)+'T09:00:00Z'},...[590,780,420,870,560].map((amount,index)=>({id:'public-expense-'+index,kind:'expense' as const,title:['Market transport','Farm supplies','Packaging materials','Equipment service','Local delivery fuel'][index]+' · demo',body:'Fictional sample expense.',amount,date:month(-index),status:'completed' as const,contactId:'',projectId:'',url:'',createdAt:month(-index)+'T09:00:00Z'}))];
 data.leadNotifier=leadNotifierSchema.parse({enabled:true,city:'Johannesburg',type:'food',lastCheck:'2026-11-27T09:00:00Z',seenIds:['demo-1','demo-2','demo-3','demo-4','demo-5'],unreadIds:['demo-1','demo-2'],matches:[
  ['demo-1','Soweto Harvest Kitchen','Orlando West'],['demo-2','Maboneng Produce Café','Maboneng'],['demo-3','Rosebank Local Pantry','Rosebank'],['demo-4','Braamfontein Green Table','Braamfontein'],['demo-5','Newtown Community Grocer','Newtown']
 ].map(([id,name,address])=>({id,name,address,phone:'',email:`contact@${id}.example`,website:'',mapUrl:'https://www.openstreetmap.org/',socials:[],foundAt:'2026-11-27T09:00:00Z'}))});
 return data;
}
