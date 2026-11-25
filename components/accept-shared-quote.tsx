'use client';
import { useState } from 'react';

export function AcceptSharedQuote({ token }: { token: string }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return <div className="project-actions">
    {confirming ? <>
      <span>Confirm acceptance of this quotation and its terms.</span>
      <button disabled={busy} className="btn primary" onClick={async () => {
        setBusy(true);
        try {
          const response = await fetch('/api/quote-accept/' + token, { method: 'POST' });
          const result = await response.json() as { error?: string };
          if (!response.ok) throw Error(result.error);
          location.reload();
        } catch (error) {
          setMessage(error instanceof Error ? error.message : 'Please try again.');
          setBusy(false);
        }
      }}>Confirm acceptance</button><button disabled={busy} className="btn" onClick={() => setConfirming(false)}>Cancel</button>
    </> : <button className="btn primary" onClick={() => setConfirming(true)}>Accept quotation</button>}
    <span role="status">{message}</span>
  </div>;
}
