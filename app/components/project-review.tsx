'use client';
import { useState } from 'react';

export function ProjectReview({ endpoint, fileId }: { endpoint: string; fileId: string }) {
  const [note, setNote] = useState('');
  const [revising, setRevising] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function send(decision: 'approved' | 'changes') {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, decision, note: decision === 'changes' ? note : '' }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw Error(result.error);
      location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Please try again.');
      setBusy(false);
    }
  }
  return <div className="project-review">
    {revising && <label>Changes needed<textarea value={note} maxLength={1000} onChange={event => setNote(event.target.value)}/></label>}
    <div className="project-actions">
      {revising ? <><button className="btn primary" disabled={busy || !note.trim()} onClick={() => send('changes')}>Send change request</button><button className="btn" disabled={busy} onClick={() => setRevising(false)}>Cancel</button></> :
        <><button className="btn primary" disabled={busy} onClick={() => send('approved')}>Approve this version</button><button className="btn" disabled={busy} onClick={() => setRevising(true)}>Request changes</button></>}
    </div>
    <p role="status">{message}</p>
  </div>;
}
