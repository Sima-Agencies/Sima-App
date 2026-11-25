'use client';
import { useState } from 'react';
import type { Workspace } from '../lib/workspace';

type Props = {
  workspace: string; revision: number; brand: Workspace['brand']; profile: Workspace['publicProfile']; onSaved: () => Promise<void>;
};

export function AdminBusinessProfile({ workspace, revision, brand, profile, onSaved }: Props) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return <details className="panel job-controls">
    <summary>Edit business profile</summary>
    <p>Save profile details for this business and its public profile draft. A previously published page can be updated from the business workspace.</p>
    <form onSubmit={async event => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      const { facebook, instagram, linkedin, youtube, reason, ...profile } = fields;
      setBusy(true);
      setMessage('');
      try {
        const response = await fetch('/api/admin/profile', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workspace, revision, reason, profile: { ...profile, social: { facebook, instagram, linkedin, youtube } } }),
        });
        const value = await response.json() as { error?: string };
        if (!response.ok) throw Error(value.error);
        setMessage('Business profile saved.');
        await onSaved();
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Profile could not be saved.'); }
      finally { setBusy(false); }
    }}>
      <div className="form-grid">
        <label>Business name<input name="name" defaultValue={profile.name || brand.business} maxLength={120} required/></label>
        <label>Tagline<input name="tagline" defaultValue={profile.tagline ?? brand.tagline} maxLength={160}/></label>
        <label>Industry<input name="industry" defaultValue={profile.industry ?? brand.industry} maxLength={100}/></label>
        <label>Location<input name="location" defaultValue={profile.location} maxLength={200}/></label>
        <label>Phone<input name="phone" defaultValue={profile.phone ?? brand.phone} maxLength={50}/></label>
        <label>Website<input name="website" type="url" defaultValue={profile.website ?? brand.website} maxLength={300}/></label>
        <label>Google listing<input name="googleProfileUrl" type="url" defaultValue={profile.googleProfileUrl} maxLength={1000}/></label>
        <label>Google review link<input name="googleReviewUrl" type="url" defaultValue={profile.googleReviewUrl} maxLength={1000}/></label>
        {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).map(network => <label key={network}>{network[0].toUpperCase() + network.slice(1)}<input type="url" name={network} defaultValue={profile.social?.[network]} maxLength={1000}/></label>)}
      </div>
      <label>About the business<textarea name="bio" defaultValue={profile.bio ?? brand.about} rows={3} maxLength={2000}/></label>
      <label>Reason for update<input name="reason" minLength={5} maxLength={500} required/></label>
      <button className="btn primary" disabled={busy}>Save profile</button>
      <p role="status">{message}</p>
    </form>
  </details>;
}
