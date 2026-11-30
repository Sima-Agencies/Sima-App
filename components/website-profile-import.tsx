'use client';
import { useState } from 'react';
import type { WebsiteProfilePreview, WebsiteSuggestions } from '../lib/website-profile';

const fields = [['name','Business name'],['tagline','Tagline'],['bio','About the business'],['location','Location'],['email','Email'],['phone','Phone'],['social','Social links'],['services','Services'],['logo','Logo']] as const;

export function WebsiteProfileImport({workspace,website,onUse}:{
 workspace:string;website:string;onUse:(suggestions:WebsiteSuggestions,source:string)=>void;
}) {
 const [preview,setPreview]=useState<WebsiteProfilePreview|null>(null);
 const [selected,setSelected]=useState(new Set<keyof WebsiteSuggestions>());
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 async function load(){
  setBusy(true);setMessage('');setPreview(null);
  try{
   const response=await fetch('/api/profile/website?workspace='+encodeURIComponent(workspace),{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({website}),
   });
   const result=await response.json() as WebsiteProfilePreview & {error?:string};
   if(!response.ok)throw Error(result.error||'Unable to read the website.');
   setPreview(result);setSelected(new Set(fields.filter(([key])=>Boolean(result.suggestions[key])).map(([key])=>key)));
  }catch(error){setMessage(error instanceof Error?error.message:'Unable to read the website.')}
  finally{setBusy(false)}
 }
 return <div className="profile-lookup">
  <button type="button" className="btn" disabled={!website.trim()||busy} onClick={()=>void load()}>{busy?'Reading website…':'Import details from website'}</button>
  {message&&<p role="status">{message}</p>}
  {preview&&<div className="website-import-preview">
   <p>Choose the details to copy into your profile. Review them before you save or publish.</p>
   <a href={preview.source} target="_blank" rel="noreferrer">{new URL(preview.source).hostname}</a>
   {fields.map(([key,label])=>{
    const value=preview.suggestions[key];if(!value)return null;
    return <label className="check-label" key={key}><input type="checkbox" checked={selected.has(key)} onChange={event=>{
     const next=new Set(selected);if(event.target.checked)next.add(key);else next.delete(key);setSelected(next);
    }}/><span><b>{label}</b><small>{key==='logo'?'Image found on your website':key==='services'&&Array.isArray(value)?value.map(item=>item.title).join(' · '):typeof value==='string'?value:Object.values(value).filter(Boolean).join(' · ')}</small></span></label>;
   })}
   <button type="button" className="btn primary" onClick={()=>{
    const chosen=Object.fromEntries(Object.entries(preview.suggestions).filter(([key])=>selected.has(key as keyof WebsiteSuggestions))) as WebsiteSuggestions;
    onUse(chosen,preview.source);setPreview(null);
   }}>{selected.size?'Use selected details':'Keep website link only'}</button>
  </div>}
 </div>;
}
