'use client';
import { useState } from 'react';
import type { GoogleListing } from '../lib/google-business';

type Match = { listing?: GoogleListing; candidates?: GoogleListing[]; error?: string };

export function GoogleBusinessCheck({ workspace, link, placeId, name, location, onUse }: {
 workspace: string; link: string; placeId: string; name: string; location: string;
 onUse: (listing: Pick<GoogleListing,'id'|'googleMapsUri'>) => void;
}) {
 const [listing, setListing] = useState<GoogleListing | null>(null);
 const [candidates,setCandidates] = useState<GoogleListing[]>([]);
 const [message,setMessage] = useState('');
 const [busy,setBusy] = useState(false);

 async function lookup(id = '') {
  if (busy) return;
  setBusy(true);setListing(null);setCandidates([]);setMessage('');
  try {
   const response = await fetch('/api/google-business?workspace=' + encodeURIComponent(workspace), {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(id?{placeId:id}:{link,name,location}),
   });
   const result = await response.json() as Match;
   if (!response.ok) throw Error(result.error || 'Google lookup unavailable.');
   setListing(result.listing || null);
   setCandidates(result.candidates || []);
   if (!result.listing && !result.candidates?.length) setMessage('No listing found. Try a full Maps link, or add your town in Optional details and retry.');
  } catch (error) {
   setMessage(error instanceof Error ? error.message : 'Google lookup unavailable.');
  } finally {setBusy(false);}
 }

 return <div className="profile-lookup">
  <button className="btn" type="button" disabled={busy||!link} onClick={()=>void lookup(placeId)}>{busy?'Checking Google…':placeId?'Load Google reviews':'Find listing and reviews'}</button>
  {message&&<p role="status">{message}</p>}
  {(candidates.length>0||listing)&&<div className="google-listing-results">
   <small className="google-maps-attribution" translate="no">Google Maps</small>
   {candidates.length>0&&!listing&&<><p>Choose the listing with your business name and address.</p>
    {candidates.map(candidate=><article key={candidate.id}><div><b>{candidate.displayName.text}</b><p>{candidate.formattedAddress}</p><a href={candidate.googleMapsUri} target="_blank" rel="noreferrer">Check address on Google Maps</a></div>
     {candidate.attributions?.map(source=><small key={source.provider}>{source.providerUri?<a href={source.providerUri} target="_blank" rel="noreferrer">{source.provider}</a>:source.provider}</small>)}
     <button type="button" className="btn" onClick={()=>void lookup(candidate.id)}>View listing</button></article>)}</>}
   {listing&&<>
    <article><div><b>{listing.displayName.text}</b><p>{listing.formattedAddress}</p>
     {listing.rating!==undefined&&<p><strong>{listing.rating} / 5</strong>{listing.userRatingCount!==undefined&&' · '+listing.userRatingCount+' Google reviews'}</p>}
     <a href={listing.googleMapsUri} target="_blank" rel="noreferrer">Read all reviews on Google Maps</a></div>
     <button type="button" className="btn primary" onClick={()=>{onUse(listing);setMessage('Listing linked to this draft. Save the profile to keep it.');}}>{placeId===listing.id?'Keep this listing':'Link this listing'}</button></article>
    {listing.attributions?.map(source=><small key={source.provider}>{source.providerUri?<a href={source.providerUri} target="_blank" rel="noreferrer">{source.provider}</a>:source.provider}</small>)}
    {Boolean(listing.reviews?.length)&&<details open><summary>Reviews returned by Google</summary>{listing.reviews!.map(review=><article className="google-review" key={review.name}>
     <div>{review.authorAttribution.photoUri&&<img src={review.authorAttribution.photoUri} width={30} height={30} alt="" referrerPolicy="no-referrer"/>}
     {review.authorAttribution.uri?<a href={review.authorAttribution.uri} target="_blank" rel="noreferrer">{review.authorAttribution.displayName}</a>:<b>{review.authorAttribution.displayName}</b>}
     <small>{review.rating}/5{review.relativePublishTimeDescription&&' · '+review.relativePublishTimeDescription}</small></div>
     {(review.originalText?.text||review.text?.text)&&<p>{review.originalText?.text||review.text?.text}</p>}
     <a href={review.googleMapsUri||listing.googleMapsUri} target="_blank" rel="noreferrer">View {review.googleMapsUri?'review':'listing'} on Google Maps</a>
    </article>)}</details>}
   </>}
  </div>}
 </div>;
}
