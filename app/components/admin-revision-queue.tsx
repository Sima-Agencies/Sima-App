'use client';
import { useEffect, useState } from 'react';

type Request = { workspace: string; jobId: string; business: string; job: string; fileId: string; fileName: string | null; note: string; at: string };

export function AdminRevisionQueue({ demo, onOpen, business }: { demo: boolean; onOpen: (workspace: string) => void; business?: string }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/project-reviews', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw Error();
        const value = await response.json() as { reviews: Request[] };
        if (!controller.signal.aborted) { setRequests(value.reviews); setFailed(false); }
      } catch { if (!controller.signal.aborted) setFailed(true); }
    }
    void load();
    const interval = window.setInterval(load, 30000);
    window.addEventListener('focus', load);
    return () => { controller.abort(); window.clearInterval(interval); window.removeEventListener('focus', load); };
  }, [demo]);
  if (demo) return null;
  const rows = requests.filter(request => !business || request.workspace === business);
  return <section className="panel form-panel admin-revision-queue">
    <h3>Client change requests {rows.length > 0 && <span className="badge">{rows.length}</span>}</h3>
    {failed ? <p role="status">Could not refresh change requests. The last loaded requests are shown below.</p> : !rows.length && <p role="status">No open change requests.</p>}
    <p role="status">{message}</p>
    {rows.map(row => <article className="shared-record" key={row.workspace + row.fileId + row.at}>
      <b>{row.business} · {row.fileName || row.job}</b><p>{row.note}</p>
      <small>{new Date(row.at).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' })}</small>
      {!business && <button className="text-btn" onClick={() => onOpen(row.workspace)}>Open business files</button>}
      {business && <button className="btn small" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          const response=await fetch('/api/admin/project-reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({workspace:row.workspace,jobId:row.jobId,fileId:row.fileId})});
          if(!response.ok)throw Error('Could not mark the request handled.');
          setRequests(requests=>requests.filter(request=>!(request.workspace===row.workspace&&request.jobId===row.jobId&&request.fileId===row.fileId)));
          setMessage('Change request marked handled.');
        }catch(error){setMessage(error instanceof Error?error.message:'Unable to update this request.');}
        finally{setBusy(false);}
      }}>Mark handled</button>}
    </article>)}
  </section>;
}
