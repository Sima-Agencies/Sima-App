'use client';
import { useState } from 'react';
import { BriefcaseBusiness, Copy, Plus } from 'lucide-react';
import { jobReadiness, type Job } from '../lib/job-workflow';
import type { Workspace } from '../lib/workspace';

export function JobRegister({ data, editable, saving, onCreate, onOpen, onDuplicate }: {
  data: Workspace; editable: boolean; saving: boolean;
  onCreate: () => void; onOpen: (id: string) => void; onDuplicate: (job: Job) => void;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const rows = [...data.jobs].reverse().flatMap(job => {
    const contact = data.contacts.find(item => item.id === job.customerId);
    const client = contact?.company || contact?.name || 'Internal job';
    const documents = [...data.quotes, ...data.invoices].filter(item => job.quoteId === item.id || job.documentIds?.includes(item.id) || ('jobId' in item && item.jobId === job.id));
    const stage = job.status === 'completed' ? 'Completed' : jobReadiness(data, job).state === 'awaiting_deposit' ? 'Awaiting deposit' : job.tasks.some(task => task.stage === 'review') ? 'Client review' : job.status === 'in_progress' ? 'In progress' : 'Planned';
    return (!status || stage === status) && [job.title, client, ...documents.map(item => item.number)].some(value => value.toLowerCase().includes(query.trim().toLowerCase())) ? [{ job, client, stage, documents }] : [];
  });
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const currentPage = Math.min(page, pages - 1);
  return <section className="panel job-register">
    <header><div><h3>Job cards</h3><p>Track work from quotation to final delivery.</p></div>{editable && <button className="btn primary" onClick={onCreate}><Plus size={17}/>Create job card</button>}</header>
    {data.jobs.length > 0 && <div className="job-register-filters">
      <label>Search<input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Job, client or document number"/></label>
      <label>Status<select value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}><option value="">All statuses</option>{['Planned', 'Awaiting deposit', 'In progress', 'Client review', 'Completed'].map(item => <option key={item}>{item}</option>)}</select></label>
    </div>}
    <div className="job-register-grid">{rows.slice(currentPage * 8, currentPage * 8 + 8).map(({ job, client, stage, documents }) => <article key={job.id}>
      <button className="job-register-title" onClick={() => onOpen(job.id)}><BriefcaseBusiness size={19}/><span><b>{job.title}</b><small>{client}{job.due && ' · Due ' + job.due.slice(0, 10)}{documents.length > 0 && ' · ' + documents.map(item => item.number).join(', ')}</small></span></button>
      <span className="badge">{stage}</span>
      <div className="job-register-progress" aria-label={job.tasks.filter(task => task.done).length+' of '+job.tasks.length+' tasks completed'}><span><i style={{width:(job.tasks.length?Math.round(job.tasks.filter(task=>task.done).length/job.tasks.length*100):0)+'%'}}/></span><small>{job.tasks.filter(task=>task.done).length} of {job.tasks.length} tasks</small></div>
      {editable && <button className="btn small" disabled={saving} onClick={() => onDuplicate(job)} aria-label={'Duplicate ' + job.title}><Copy size={15}/>Duplicate</button>}
    </article>)}</div>
    {!rows.length && <p>{data.jobs.length ? 'No jobs match the current filters.' : 'Create a job card or accept a quotation to start planning work.'}</p>}
    {pages > 1 && <footer><button className="btn small" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button><span>{currentPage + 1} of {pages}</span><button className="btn small" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)}>Next</button></footer>}
  </section>;
}
