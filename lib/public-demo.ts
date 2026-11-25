import {lulekaDemo} from './luleka-demo';
import {crmDealSchema} from './crm';
import {productSchema} from './commerce';
export function publicDemoWorkspace(){const data=lulekaDemo();
 data.products=[
  productSchema.parse({id:'demo-pos-veg',name:'Seasonal vegetable box',unit:'box',price:180,openingStock:24,createdAt:'2026-11-01T09:00:00Z'}),
  productSchema.parse({id:'demo-pos-eggs',name:'Free-range eggs, tray of 30',unit:'tray',price:95,openingStock:15,createdAt:'2026-11-01T09:00:00Z'}),
  productSchema.parse({id:'demo-pos-delivery',name:'Local delivery',unit:'trip',price:150,createdAt:'2026-11-01T09:00:00Z'})
 ];
 data.crmDeals=[{title:'Weekly produce supply',value:7500,stage:'Proposal' as const},{title:'Restaurant introduction',value:3200,stage:'Contacted' as const},{title:'Community vegetable order',value:1800,stage:'Won' as const}].map((d,i)=>crmDealSchema.parse({id:'public-deal-'+i,...d,contactId:data.contacts[i%Math.max(1,data.contacts.length)]?.id||'',source:'Fictional demonstration',createdAt:'2026-11-01T09:00:00Z',nextFollowUp:'2026-11-12',notes:'Fictional example. No real customer or transaction.'}));
 data.operatingRecords=[...(data.operatingRecords||[]),{id:'public-meeting',kind:'meeting',title:'Launch planning · sample',body:'Review the example campaign and next delivery steps.',amount:0,date:'2026-11-12',status:'active',contactId:'',projectId:data.jobs[0]?.id||'',url:'',createdAt:'2026-11-01T09:00:00Z'}];return data;
}
