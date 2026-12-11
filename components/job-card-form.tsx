'use client';
import {useState,type FormEvent} from 'react';
import {productSchema} from '../lib/commerce';
import type {Workspace} from '../lib/workspace';

type Job=Workspace['jobs'][number];
type Props={data:Workspace;existing?:Job;save:(next:Workspace)=>Promise<boolean>;onDone:(id:string)=>void;onError:(message:string)=>void;saving:boolean};

export function JobCardForm({data,existing,save,onDone,onError,saving}:Props){
 const [busy,setBusy]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy||saving)return;
  const fields=Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
  const start=fields.start||'',due=fields.due||'';
  if(!start||!due||due<start){onError('Choose a start date and a completion date on or after it.');return;}
  const newClient=fields.newClientName?.trim().slice(0,120)||'';
  const newService=fields.newServiceName?.trim().slice(0,160)||'';
  if(!newClient&&!fields.customerId){onError('Choose a client or add a new one.');return;}
  if(!newService&&!fields.serviceId){onError('Choose a service or add a new one.');return;}
  if(newClient&&data.contacts.length>=500||newService&&data.products.length>=500||!existing&&data.jobs.length>=500){onError('This workspace has reached a record limit.');return;}
  const clientId=newClient?crypto.randomUUID():fields.customerId;
  const serviceId=newService?crypto.randomUUID():fields.serviceId;
  const serviceName=newService||data.products.find(item=>item.id===serviceId)?.name||'Service';
  const title=(fields.title?.trim()||serviceName).slice(0,200),jobId=existing?.id||crypto.randomUUID(),scheduleId=jobId+':schedule';
  const task:Job['tasks'][number]={id:scheduleId,title,assignee:'',start,due,stage:'todo',done:false,priority:'medium'};
  const tasks=existing?.tasks.some(item=>item.id===scheduleId)?existing.tasks.map(item=>item.id===scheduleId?{...item,title,start,due}:item):existing?.tasks.length===50?existing.tasks:[...(existing?.tasks||[]),task];
  const photoAssetId=fields.photoAssetId||undefined;
  const job:Job=existing?{...existing,customerId:clientId,serviceId,photoAssetId,title,brief:fields.notes?.trim().slice(0,2000)||'',start,due,tasks}:{id:jobId,quoteId:'',customerId:clientId,serviceId,photoAssetId,title,brief:fields.notes?.trim().slice(0,2000)||'',start,due,status:'planned',tasks,deliverables:[],createdAt:new Date().toISOString()};
  const next:Workspace={...data,contacts:newClient?[...data.contacts,{id:clientId,name:newClient,company:fields.newClientCompany?.trim().slice(0,160)||'',email:fields.newClientEmail?.trim().slice(0,160)||'',phone:fields.newClientPhone?.trim().slice(0,60)||''}]:data.contacts,products:newService?[...data.products,productSchema.parse({id:serviceId,name:newService,price:0,createdAt:new Date().toISOString()})]:data.products,jobs:existing?data.jobs.map(item=>item.id===existing.id?job:item):[...data.jobs,job]};
  setBusy(true);try{if(await save(next))onDone(jobId);else onError('Could not save the job card. Try again.')}finally{setBusy(false)}
 }
 return <><h2>{existing?'Edit job card':'Create job card'}</h2><p>Choose a client, service and dates. The job appears in your task list and timeline automatically.</p><form onSubmit={event=>void submit(event)}>
  <div className="form-grid"><label className="field"><span>Client</span><select name="customerId" defaultValue={existing?.customerId||''}><option value="">Choose a client</option>{data.contacts.map(item=><option key={item.id} value={item.id}>{item.company||item.name}</option>)}</select></label><label className="field"><span>Or add a new client</span><input name="newClientName" maxLength={120} placeholder="Client name"/></label><label className="field"><span>New client business (optional)</span><input name="newClientCompany" maxLength={160}/></label><label className="field"><span>New client email (optional)</span><input name="newClientEmail" type="email" maxLength={160}/></label><label className="field"><span>New client phone (optional)</span><input name="newClientPhone" maxLength={60}/></label></div>
  <div className="form-grid"><label className="field"><span>Service</span><select name="serviceId" defaultValue={existing?.serviceId||''}><option value="">Choose a service</option>{data.products.filter(item=>item.active).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field"><span>Or add a new service</span><input name="newServiceName" maxLength={160} placeholder="e.g. Website design"/></label></div>
  <label className="field"><span>Job title (optional)</span><input name="title" maxLength={200} defaultValue={existing?.title||''} placeholder="Uses the service name if left blank"/></label>
  <label className="field"><span>Job photo (optional)</span><select name="photoAssetId" defaultValue={existing?.photoAssetId||''}><option value="">No photo</option>{data.assets.filter(item=>item.category==='Photos'||item.category==='Cover photos').map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
  <div className="form-grid"><label className="field"><span>Start date</span><input name="start" type="date" required defaultValue={existing?.start||existing?.tasks.find(item=>item.start)?.start||''}/></label><label className="field"><span>Completion date</span><input name="due" type="date" required defaultValue={existing?.due||''}/></label></div>
  <label className="field"><span>Notes</span><textarea name="notes" maxLength={2000} defaultValue={existing?.brief||''} placeholder="What does this client need?"/></label>
  <button className="btn primary" type="submit" disabled={saving||busy}>{busy||saving?'Saving…':'Save job card'}</button>
 </form></>;
}
