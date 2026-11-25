'use client';
import { useState } from 'react';
import { JobTemplates } from './job-templates';
import { jobReadiness, recordDepositManually, setDepositRequired, startWork, type Job } from '../lib/job-workflow';
import { money, type Workspace } from '../lib/workspace';

const groups = ['Review', 'Web', 'Print', 'Social', 'Editable originals'];
const whatsapp = (url: string) => 'https://wa.me/?text=' + encodeURIComponent(url);

type Props = {
  onOpenJob: (id: string) => void;
  job: Job; data: Workspace; workspace: string; role: string; name: string; demo: boolean;
  save: (data: Workspace) => Promise<boolean>; onOpen: (ref: { kind: 'quote' | 'invoice'; id: string }) => void;
};

export function JobCardControls({ job, data, workspace, role, name, demo, save, onOpen, onOpenJob }: Props) {
  const [percent, setPercent] = useState(String(job.deposit?.percent || 50));
  const [note, setNote] = useState('');
  const [documentLinks, setDocumentLinks] = useState('');
  const [email, setEmail] = useState(data.contacts.find(contact => contact.id === job.customerId)?.email || '');
  const [available, setAvailable] = useState<{ id: string; name: string; restricted: boolean }[]>([]);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [url, setUrl] = useState('');
  const [taskId, setTaskId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const editable = ['owner', 'editor'].includes(role);
  const readiness = jobReadiness(data, job);
  const stage = job.status === 'completed' ? 5 : job.tasks.some(task => task.stage === 'review') ? 4 : job.status === 'in_progress' ? 3 : readiness.state === 'awaiting_deposit' ? 2 : 1;
  const confirmDeposit = () => {
    if (window.confirm('Record that the required deposit has been received?')) void update(() => recordDepositManually(data, job.id, { name, role }));
  };
  const endpoint = '?workspace=' + encodeURIComponent(workspace);
  const docs = [
    ...data.quotes.filter(item => item.id === job.quoteId || job.documentIds?.includes(item.id)).map(item => ({ ...item, kind: 'quote' as const })),
    ...data.invoices.filter(item => item.jobId === job.id || job.documentIds?.includes(item.id)).map(item => ({ ...item, kind: 'invoice' as const })),
  ];
  const otherTasks = data.jobs.filter(item => item.id !== job.id).flatMap(item =>
    item.tasks.map(task => ({ ...task, job: item })));
  const links = otherTasks.filter(task => job.linkedTaskIds?.includes(task.id));
  function linkTask(id: string, add: boolean) {
    return update(() => ({ ...data, jobs: data.jobs.map(item => item.id === job.id ?
      { ...item, linkedTaskIds: add ? [...new Set([...(item.linkedTaskIds || []), id])] : item.linkedTaskIds?.filter(task => task !== id) } : item) }));
  }
  async function update(action: () => Workspace) {
    setMessage('');
    try {
      if (!await save(action())) setMessage('Job changes were not saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to update job.');
    }
  }
  async function share(revoke = false) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/project-share' + endpoint, {
        method: revoke ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: job.id, files: revoke ? [] : Object.entries(files).map(([id, group]) => ({ id, group })), note: revoke ? '' : note, email: revoke ? '' : email.trim(), documents: revoke ? [] : documentLinks.split(/\s+/).filter(Boolean).map(link => {
          const match = new URL(link, location.origin).pathname.match(/^\/invoice\/([a-f0-9-]{72})$/);
          if (!match) throw Error('Paste secure document links generated in the Share tab.');
          return match[1];
        }) }),
      });
      const result = await response.json() as { error?: string; url?: string };
      if (!response.ok) throw Error(result.error);
      setUrl(revoke ? '' : result.url || '');
      setMessage(revoke ? 'Client links revoked.' : 'Client link ready. It expires in 30 days.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to manage link.');
    } finally { setBusy(false); }
  }
  function teamUrl() {
    const target = new URL('/business', location.origin);
    if (workspace) target.searchParams.set('workspace', workspace);
    target.searchParams.set('view', 'projects');
    target.searchParams.set('job', job.id);
    return target.href;
  }
  return <>
    <ol className="panel project-progress" aria-label="Job progress">{['Quote approved','Job card created','Deposit','Work in progress','Client review','Final handover'].map((label,index)=><li key={label} aria-current={index===stage?'step':undefined}><i>{index<stage&&(index!==0||job.quoteId)?'✓':index+1}</i>{label}</li>)}</ol>
    {job.status!=='completed'&&<section className="project-next-action">
      <div><small>NEXT ACTION</small><strong>{readiness.state==='awaiting_deposit'?'Confirm the '+job.deposit?.percent+'% deposit to start work':stage===4?'Review client feedback':stage===3?'Continue delivering this job':'Prepare the work'}</strong>
      {readiness.state==='awaiting_deposit'&&readiness.due>0&&<small>{money(readiness.due)} needed · {money(readiness.paid)} recorded</small>}</div>
      {editable&&readiness.state==='awaiting_deposit'?<button className="btn" onClick={confirmDeposit}>Record deposit</button>:editable&&job.status==='planned'&&<button className="btn" onClick={()=>update(()=>startWork(data,job.id))}>Start work</button>}
    </section>}
    <div className="project-actions">{!demo&&<button className="btn" onClick={()=>window.open(whatsapp(teamUrl()),'_blank','noopener,noreferrer')}>Share with team</button>}
     {editable&&!demo&&<button className="btn" onClick={event=>{
       const details=event.currentTarget.parentElement?.nextElementSibling;
       if(details instanceof HTMLDetailsElement){details.open=true;const sharing=details.querySelector('details[data-client-sharing]');if(sharing instanceof HTMLDetailsElement){sharing.open=true;sharing.scrollIntoView({block:'nearest'});}}
     }}>Share with client</button>}</div>
    <details className="panel job-controls">
    <summary>Job details & sharing {readiness.state === 'awaiting_deposit' && ' · Awaiting deposit'}</summary>
    <div className="project-actions">
      {docs.map(doc => <button className="btn" key={doc.id} onClick={() => onOpen(doc)}>{doc.number}</button>)}

    </div>
    {job.owner && <p>Owner: {data.members.find(member => member.id === job.owner)?.name || 'Unassigned'}</p>}
    <details><summary>Linked tasks ({links.length})</summary>
      {links.map(task => <div className="project-actions" key={task.id}><button className="btn" onClick={() => onOpenJob(task.job.id)}>{task.title} · {task.job.title}</button>{editable && <button className="btn" onClick={() => linkTask(task.id, false)}>Remove link</button>}</div>)}
      {editable && <div className="project-actions"><label>Existing task<select value={taskId} onChange={event => setTaskId(event.target.value)}><option value="">Choose a task</option>{otherTasks.filter(task => !job.linkedTaskIds?.includes(task.id)).map(task => <option key={task.id} value={task.id}>{task.title} · {task.job.title}</option>)}</select></label><button className="btn" disabled={!taskId || links.length >= 50} onClick={() => { void linkTask(taskId, true); setTaskId(''); }}>Link task</button></div>}
    </details>
    {editable && <JobTemplates data={data} job={job} save={save}/>}
    {editable && <details><summary>Deposit & progress</summary>
      <p>{readiness.reason || 'Ready to start'}</p>
      {job.status === 'planned' && !job.deposit?.confirmedAt && <div className="project-actions">
        <label>Deposit % <input type="number" min="1" max="100" value={percent} onChange={event => setPercent(event.target.value)}/></label>
        <button className="btn" onClick={() => update(() => setDepositRequired(data, job.id, Number(percent)))}>Set deposit</button>
      </div>}
      <div className="project-actions">
        {readiness.state === 'awaiting_deposit' && <button className="btn" onClick={() => {
          if (window.confirm('Record that the required deposit has been received?')) void update(() => recordDepositManually(data, job.id, { name, role }));
        }}>Confirm deposit received</button>}
        {job.status === 'planned' && <button className="btn primary" disabled={readiness.state === 'awaiting_deposit'} onClick={() => update(() => startWork(data, job.id))}>Start work</button>}
      </div>
    </details>}
    {!!job.reviews?.length && <details><summary>Review history ({job.reviews.length})</summary>{job.reviews.map(review => <p key={review.fileId}>{review.by} · {review.decision === 'approved' ? 'Approved' : 'Changes requested'} · {review.at.slice(0, 10)}{review.note ? ' · ' + review.note : ''}</p>)}</details>}
    {editable && !demo && <details data-client-sharing onToggle={async event => {
      if (!event.currentTarget.open) return;
      try {
        const response = await fetch('/api/vault' + endpoint);
        if (!response.ok) throw Error();
        const result = await response.json() as { files: typeof available };
        setAvailable(result.files.filter(file => !file.restricted));
      } catch { setMessage('Unable to load your workspace files.'); }
    }}><summary>Share with client</summary>
      <label>Client email for approvals <input type="email" maxLength={160} value={email} onChange={event => setEmail(event.target.value)}/></label>
      <label>Client update <textarea maxLength={1000} value={note} onChange={event => setNote(event.target.value)}/></label>
      {docs.length>0&&<label>Optional secure document links <textarea value={documentLinks} maxLength={1900} placeholder="Paste links from each document’s Share tab, one per line" onChange={event=>setDocumentLinks(event.target.value)}/></label>}
      <p>Select files already uploaded to your private vault. Upload a new file for each review version.</p>
      <div className="project-file-picker">{available.map(file => <label key={file.id}>{file.name}<select aria-label={'Share ' + file.name} value={files[file.id] || ''} onChange={event => {
        const selected = { ...files };
        if (event.target.value) selected[file.id] = event.target.value;
        else delete selected[file.id];
        setFiles(selected);
      }}><option value="">Private</option>{groups.map(group => <option key={group}>{group}</option>)}</select></label>)}</div>
      <div className="project-actions">
        <button className="btn primary" disabled={busy} onClick={() => share()}>Create client link</button>
        <button className="btn" disabled={busy} onClick={() => { if (window.confirm('Revoke all client links for this job?')) void share(true); }}>Revoke client links</button>
        {url && <><a className="btn" href={url} target="_blank" rel="noreferrer">Open client page</a><a className="btn" href={whatsapp(url)} target="_blank" rel="noreferrer">Share on WhatsApp</a></>}
      </div>
    </details>}
    <p role="status">{message}</p>
    </details></>;
}
