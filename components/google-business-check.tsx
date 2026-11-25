'use client';
import { useState } from 'react';

type Listing = { displayName: { text: string }; formattedAddress?: string; googleMapsUri: string; rating?: number; userRatingCount?: number; error?: string };

export function GoogleBusinessCheck({ workspace, onUse }: { workspace: string; onUse: (url: string) => void }) {
  const [id, setId] = useState('');
  const [listing, setListing] = useState<Listing | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return <details><summary>Connect Google Business Profile</summary>
    <p>Check the listing using its Google Place ID, or paste its public link above.</p>
    <label>Google Place ID<input value={id} maxLength={255} onChange={event => { setId(event.target.value); setListing(null); }}/></label>
    <button className="btn" type="button" disabled={busy || !id.trim()} onClick={async () => {
      setBusy(true);
      setMessage('');
      try {
        const response = await fetch('/api/google-business?workspace=' + encodeURIComponent(workspace), {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ placeId: id }),
        });
        const result = await response.json() as Listing;
        if (!response.ok) throw Error(result.error);
        setListing(result);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Google lookup unavailable.');
      } finally { setBusy(false); }
    }}>Check listing</button>
    {listing && <div className="project-actions"><p><strong>{listing.displayName.text}</strong><br/>{listing.formattedAddress}<br/>
      {listing.rating !== undefined && listing.userRatingCount !== undefined && <>{listing.rating} / 5 · {listing.userRatingCount} reviews<br/></>}
      <a href={listing.googleMapsUri} target="_blank" rel="noreferrer">View on Google Maps</a></p>
      <button type="button" className="btn primary" onClick={() => { onUse(listing.googleMapsUri); setListing(null); setMessage('Listing selected. Save the profile to keep this link.'); }}>Use this listing</button>
    </div>}
    <p role="status">{message}</p>
  </details>;
}
