'use client';
import { useState } from 'react';

type Props = {
  workspace: string; ownerEmail: string;
  projects: { id: string; title: string }[];
  files: { id: string; name: string }[];
};
const groups = ['Review', 'Web', 'Print', 'Social', 'Editable originals'];

export function AdminProjectDelivery({ workspace, ownerEmail, projects, files }: Props) {
  const [jobId, setJobId] = useState(projects[0]?.id || '');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const [email, setEmail] = useState(ownerEmail);
  const [result, setResult] = useState({ project: '', invite: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function action(kind: 'project' | 'invite' | 'revoke') {
    setBusy(true);
    setMessage('');
    try {
      const path = '/api/project-share?admin=1&workspace=' + encodeURIComponent(workspace) + (kind === 'invite' ? '&invite=1' : '');
      const response = await fetch(path, {
        method: kind === 'revoke' ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: kind === 'invite' ? 'activation' : jobId,
          email: kind === 'invite' ? ownerEmail : kind === 'revoke' ? '' : email,
          note: kind === 'project' ? note : '',
          files: kind === 'project' ? Object.entries(selected).filter(([, group]) => !!group).map(([id, group]) => ({ id, group })) : [],
        }),
      });
      const payload = await response.json() as { url?: string; error?: string };
      if (!response.ok) throw Error(payload.error);
      if (kind === 'revoke') { setResult(value => ({ ...value, project: '' })); setMessage('Project links revoked.'); }
      else setResult(value => ({ ...value, [kind]: payload.url || '' }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to prepare this link.');
    } finally { setBusy(false); }
  }
  return <details className="panel job-controls">
    <summary>Client brand assets · Delivery links</summary>
    <label>Client project <select value={jobId} onChange={event => { setJobId(event.target.value); setSelected({}); setResult(value => ({ ...value, project: '' })); }}>
      {!projects.length && <option value="">No client projects</option>}
      {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
    </select></label>
    <label>Reviewer’s email<input type="email" value={email} onChange={event => setEmail(event.target.value)}/></label>
    <label>Message to client<textarea value={note} maxLength={1000} onChange={event => setNote(event.target.value)}/></label>
    <div className="project-file-picker">{files.map(file => <label key={file.id}>{file.name}<select value={selected[file.id] || ''} onChange={event => setSelected(state => ({ ...state, [file.id]: event.target.value }))}>
      <option value="">Exclude from link</option>{groups.map(group => <option key={group}>{group}</option>)}
    </select></label>)}</div>
    <div className="project-actions">
      <button className="btn primary" disabled={busy || !jobId} onClick={() => action('project')}>Create client link</button>
      <button className="btn" disabled={busy || !jobId} onClick={() => { if (window.confirm('Revoke all shared links for this project?')) void action('revoke'); }}>Revoke project links</button>
      {result.project && <><a className="btn" href={result.project} target="_blank" rel="noreferrer">Open link</a><a className="btn" href={'https://wa.me/?text=' + encodeURIComponent(result.project)} target="_blank" rel="noreferrer">Share on WhatsApp</a></>}
    </div>
    <details><summary>Separate workspace invitation</summary>
      <p>Send only to the designated business owner. File access uses the separate project link.</p>
      <button className="btn" disabled={busy || !ownerEmail} onClick={() => action('invite')}>Create activation link</button>
      {result.invite && <label>Activation link<input readOnly value={result.invite} onFocus={event => event.target.select()}/></label>}
    </details>
    <p role="status">{message}</p>
  </details>;
}
