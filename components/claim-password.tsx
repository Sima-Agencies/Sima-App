'use client';
import { useState } from 'react';

export function ClaimPassword({ token }: { token: string }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return <details><summary>Set a password for future sign-in</summary>
    {!done && <form onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = new FormData(form);
      setBusy(true);
      try {
        const response = await fetch('/api/project-claim/' + token, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: values.get('password'), confirm: values.get('confirm') }),
        });
        const result = await response.json() as { error?: string };
        if (!response.ok) throw Error(result.error);
        form.reset();
        setDone(true);
        setMessage('Password set. You can now open your Business Hub.');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to set the password.');
      } finally { setBusy(false); }
    }}>
      <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
      <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
      <button className="btn" disabled={busy}>Set password</button>
    </form>}
    <p role="status">{message}</p>
  </details>;
}
