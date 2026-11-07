import {lulekaDemo} from './luleka-demo';
import {crmDealSchema} from './crm';
export function publicDemoWorkspace(){const data=lulekaDemo();
 data.crmDeals=[{title:'Weekly produce supply',value:7500,stage:'Proposal' as const},{title:'Restaurant introduction',value:3200,stage:'Contacted' as const},{title:'Community vegetable order',value:1800,stage:'Won' as const}].map((d,i)=>crmDealSchema.parse({id:'public-deal-'+i,...d,contactId:data.contacts[i%Math.max(1,data.contacts.length)]?.id||'',source:'Fictional demonstration',createdAt:'2026-11-01T09:00:00Z',nextFollowUp:'2026-11-12',notes:'Fictional example. No real customer or transaction.'}));
 data.operatingRecords=[...(data.operatingRecords||[]),{id:'public-meeting',kind:'meeting',title:'Launch planning · sample',body:'Review the example campaign and next delivery steps.',amount:0,date:'2026-11-12',status:'active',contactId:'',projectId:data.jobs[0]?.id||'',url:'',createdAt:'2026-11-01T09:00:00Z'}];return data;
}
