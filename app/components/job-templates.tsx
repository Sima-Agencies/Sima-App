'use client';
import { useState } from 'react';
import type { Workspace } from '../lib/workspace';
import type { Job } from '../lib/job-workflow';

const starter = { id: 'branding-package', title: 'Brand Identity Package', match: 'Brand identity', tasks: ['Discovery and brief', 'Develop concepts', 'Customer review', 'Final asset handover'] };

export function JobTemplates({ data, job, save }: { data: Workspace; job: Job; save: (data: Workspace) => Promise<boolean> }) {
  const templates = [starter, ...(data.jobTemplates || [])];
  const documents = [...data.quotes, ...data.invoices].filter(document => job.quoteId === document.id || job.documentIds?.includes(document.id));
  const context = [job.title, ...documents.flatMap(document => document.lines.map(line => line.description))].join(' ').toLowerCase();
  const suggested = templates.find(template => template.match && context.includes(template.match.toLowerCase())) || starter;
  const [id, setId] = useState(suggested.id);
  const [lines, setLines] = useState(suggested.tasks.join('\n'));
  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [message, setMessage] = useState('');
  const tasks = [...new Set(lines.split('\n').map(line => line.trim().slice(0, 240)).filter(Boolean))];
  return <details><summary>Job templates</summary>
    <label>Template<select value={id} onChange={event => {
      const selected = templates.find(template => template.id === event.target.value);
      if (selected) { setId(selected.id); setLines(selected.tasks.join('\n')); }
    }}>{templates.map(template => <option key={template.id} value={template.id}>{template.title}</option>)}</select></label>
    <label>Tasks to add<textarea rows={4} value={lines} maxLength={3600} onChange={event => setLines(event.target.value)}/></label>
    <button type="button" className="btn" disabled={!tasks.length || tasks.length > 15} onClick={async () => {
      const fresh = tasks.filter(task => !job.tasks.some(item => item.title.toLowerCase() === task.toLowerCase()));
      if (job.tasks.length + fresh.length > 50) { setMessage('This job can contain up to 50 tasks.'); return; }
      const next = { ...job, templateId: id, tasks: [...job.tasks, ...fresh.map(task => ({
        id: crypto.randomUUID(), title: task, stage: 'todo' as const, done: false, priority: 'medium' as const, assignee: '', start: '', due: '',
      }))] };
      if (await save({ ...data, jobs: data.jobs.map(existing => existing.id === job.id ? next : existing) })) setMessage(fresh.length ? 'Tasks added.' : 'These tasks are already on the job.');
    }}>Apply to this job</button>
    <details><summary>Save a reusable template</summary>
      <label>Name<input value={title} maxLength={160} onChange={event => setTitle(event.target.value)}/></label>
      <label>Suggest for this product or service<input value={service} maxLength={160} onChange={event => setService(event.target.value)} list="job-service-names"/></label>
      <datalist id="job-service-names">{data.products.filter(product => product.active).map(product => <option key={product.id} value={product.name}/>)}</datalist>
      <button type="button" className="btn" disabled={!title.trim() || !tasks.length || tasks.length > 15 || (data.jobTemplates?.length || 0) >= 40} onClick={async () => {
        const template = { id: crypto.randomUUID(), title: title.trim(), match: service.trim(), tasks };
        if (await save({ ...data, jobTemplates: [...(data.jobTemplates || []), template] })) { setId(template.id); setMessage('Template saved.'); }
      }}>Save template</button>
    </details>
    <p role="status">{message}</p>
  </details>;
}
