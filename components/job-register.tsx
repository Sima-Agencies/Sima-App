'use client';
import {useState} from 'react';
import {ArrowRight,BriefcaseBusiness,Copy,Plus} from 'lucide-react';
import {jobReadiness,type Job} from '../lib/job-workflow';
import {displayDay} from '../lib/home-infographics';
import type {Workspace} from '../lib/workspace';

export function JobRegister({data,editable,saving,onCreate,onOpen,onGantt,onDuplicate,onToggleTask}:{
 data:Workspace;editable:boolean;saving:boolean;onCreate:()=>void;onOpen:(id:string)=>void;onGantt:(id:string)=>void;onDuplicate:(job:Job)=>void;onToggleTask:(jobId:string,taskId:string,done:boolean)=>void;
}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[page,setPage]=useState(0);
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const weekEnd=new Date(today+'T12:00:00Z');weekEnd.setUTCDate(weekEnd.getUTCDate()+7);
 const dueThisWeek=data.jobs.filter(job=>job.status!=='completed'&&job.due&&job.due.slice(0,10)>=today&&job.due.slice(0,10)<=weekEnd.toISOString().slice(0,10)).length;
 const rows=[...data.jobs].reverse().flatMap(job=>{
  const contact=data.contacts.find(item=>item.id===job.customerId);
  const client=contact?.company||contact?.name||'Internal job';
  const documents=[...data.quotes,...data.invoices].filter(item=>job.quoteId===item.id||job.documentIds?.includes(item.id)||('jobId' in item&&item.jobId===job.id));
  const stage=job.status==='completed'?'Completed':jobReadiness(data,job).state==='awaiting_deposit'?'Awaiting deposit':job.tasks.some(task=>task.stage==='review')?'Client review':job.status==='in_progress'?'In progress':'Planned';
  return (!status||stage===status)&&[job.title,client,...documents.map(item=>item.number)].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))?[{job,client,stage,documents}]:[];
 });
 const pages=Math.max(1,Math.ceil(rows.length/8)),currentPage=Math.min(page,pages-1);
 const featured=rows.find(item=>item.job.status!=='completed')||rows[0];
 const scheduled=data.jobs.flatMap(job=>job.tasks.filter(task=>task.due).map(task=>({job,task}))).filter(item=>!item.task.done).sort((a,b)=>a.task.due.localeCompare(b.task.due)).slice(0,5);
 const photo=(job:Job)=>data.assets.find(item=>item.id===job.photoAssetId)?.image;
 return <section className="job-register">
  <header className="job-register-heading"><div><p>{data.jobs.filter(job=>job.status==='in_progress').length} jobs in progress · {dueThisWeek} due this week</p><h2>Job cards</h2></div>{editable&&<button className="btn primary" onClick={onCreate}><Plus size={18}/>New job</button>}</header>
  {data.jobs.length>0&&<div className="job-register-filters"><label>Search<input value={query} onChange={event=>{setQuery(event.target.value);setPage(0)}} placeholder="Job, client or document number"/></label><label>Status<select value={status} onChange={event=>{setStatus(event.target.value);setPage(0)}}><option value="">All statuses</option>{['Planned','Awaiting deposit','In progress','Client review','Completed'].map(item=><option key={item}>{item}</option>)}</select></label></div>}
  <div className="job-register-grid">{rows.slice(currentPage*8,currentPage*8+8).map(({job,client,stage,documents},index)=>{
   const done=job.tasks.filter(task=>task.done).length,progress=job.tasks.length?Math.round(done/job.tasks.length*100):0,src=photo(job);
   return <article key={job.id} className={index===0?'featured':''}><button className="job-register-title" onClick={()=>onOpen(job.id)} aria-label={`Open ${job.title}`}><span className="job-register-photo">{src?<img src={src} alt={`${job.title} job photo`}/>:<span className="job-register-placeholder"><BriefcaseBusiness size={28}/><small>Add a job photo in Edit</small></span>}<span className="job-register-photo-arrow"><ArrowRight size={17}/></span><span className="job-register-status">{stage}</span></span><span className="job-register-card-copy"><b>{job.title}</b><small>{client}{job.due&&' · Due '+displayDay(job.due)}{documents.length>0&&' · '+documents.map(item=>item.number).join(', ')}</small><span className="job-register-progress" aria-label={`${done} of ${job.tasks.length} tasks completed`}><span><i style={{width:progress+'%'}}/></span><small>{done} of {job.tasks.length}</small></span></span></button>{editable&&<button className="job-register-duplicate" disabled={saving} onClick={()=>onDuplicate(job)} aria-label={`Duplicate ${job.title}`}><Copy size={14}/>Duplicate</button>}</article>
  })}</div>
  {!rows.length&&<div className="panel job-register-empty"><p>{data.jobs.length?'No jobs match the current filters.':'Create a job card or accept a quotation to start planning work.'}</p>{!data.jobs.length&&editable&&<button className="btn primary" onClick={onCreate}>Create a job card</button>}</div>}
  {pages>1&&<footer className="job-register-pages"><button className="btn small" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><span>{currentPage+1} of {pages}</span><button className="btn small" disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>Next</button></footer>}
  <div className="job-register-bottom"><section className="panel job-register-tasks"><header><h3>Tasks{featured?' · '+featured.job.title:''}</h3>{featured&&<button type="button" onClick={()=>onOpen(featured.job.id)}>View all →</button>}</header>{featured?.job.tasks.length?featured.job.tasks.slice(0,5).map(task=><label key={task.id}><input type="checkbox" checked={task.done} disabled={!editable||saving} onChange={()=>onToggleTask(featured.job.id,task.id,!task.done)}/><span className={task.done?'done':''}>{task.title}</span><small>{task.due?displayDay(task.due):data.members.find(member=>member.id===task.assignee)?.name||''}</small></label>):<p>{featured?'No tasks in this job yet. Open the job to add the first task.':'Create a job to start its task list.'}</p>}</section><section className="panel job-register-timeline"><header><h3>Timeline</h3><span>Next work</span></header>{scheduled.length?<ol>{scheduled.map(({job,task})=><li key={`${job.id}:${task.id}`}><button type="button" onClick={()=>onOpen(job.id)}><span><b>{task.title}</b><small>{job.title}</small></span><time>{displayDay(task.due)}</time></button></li>)}</ol>:<p>No upcoming task dates. Add dates to a job card to build your timeline.</p>}<button className="job-register-gantt" type="button" onClick={()=>featured&&onGantt(featured.job.id)} disabled={!featured}>Open full Gantt →</button></section></div>
 </section>;
}
