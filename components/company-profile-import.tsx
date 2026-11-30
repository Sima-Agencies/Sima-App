'use client';
import {useState} from 'react';
import type {WebsiteSuggestions} from '../lib/website-profile';

const labels=[['name','Business name'],['tagline','Tagline'],['bio','About'],['location','Location'],['email','Email'],['phone','Phone'],['services','Services']] as const;

export function CompanyProfileImport({workspace,onUse}:{workspace:string;onUse:(fields:WebsiteSuggestions)=>void}){
 const [file,setFile]=useState<File|null>(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[suggestions,setSuggestions]=useState<WebsiteSuggestions|null>(null),[selected,setSelected]=useState(new Set<keyof WebsiteSuggestions>());
 async function extract(){if(!file||!consent)return;setBusy(true);setMessage('');setSuggestions(null);
  try{
   if(file.size>5000000||!['application/pdf','image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PDF or image smaller than 5 MB.');
   const form=new FormData();form.set('file',file);form.set('category','Documents');
   const upload=await fetch('/api/vault?workspace='+encodeURIComponent(workspace),{method:'POST',body:form});
   const stored=await upload.json() as {file?:{id:string};error?:string};
   if(!upload.ok||!stored.file)throw Error(stored.error||'Unable to save the private document.');
   const response=await fetch('/api/profile/company-document?workspace='+encodeURIComponent(workspace),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fileId:stored.file.id,consent:true})});
   const result=await response.json() as {suggestions?:WebsiteSuggestions;error?:string};
   if(!response.ok||!result.suggestions)throw Error(result.error||'Unable to read the company profile.');
   setSuggestions(result.suggestions);setSelected(new Set(labels.filter(([key])=>Boolean(result.suggestions?.[key])).map(([key])=>key)));
   setMessage('Review the suggested details below. The original remains private in Documents.');
  }catch(error){setMessage(error instanceof Error?error.message:'Unable to read the profile.')}finally{setBusy(false)}
 }
 return <div className="profile-lookup"><h4>Import from a company profile</h4><p className="muted">Upload a PDF or image for AI to suggest business details and services. Review every field before saving. Upload your logo separately if needed.</p>
  <label className="field"><span>Company profile document</span><input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={event=>{setFile(event.target.files?.[0]||null);setSuggestions(null)}}/></label>
  <label className="check-label"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/> Allow AI to read this private document for profile suggestions.</label>
  <button type="button" className="btn" disabled={!file||!consent||busy} onClick={()=>void extract()}>{busy?'Reading profile…':'Suggest details from document'}</button>
  {message&&<p role="status">{message}</p>}
  {suggestions&&<div className="website-import-preview">{labels.map(([key,label])=>{const value=suggestions[key];if(!value||Array.isArray(value)&&!value.length)return null;return <label className="check-label" key={key}><input type="checkbox" checked={selected.has(key)} onChange={event=>{const next=new Set(selected);if(event.target.checked)next.add(key);else next.delete(key);setSelected(next)}}/><span><b>{label}</b><small>{Array.isArray(value)?value.map(item=>item.title).join(' · '):value}</small></span></label>})}
   <button type="button" className="btn primary" disabled={!selected.size} onClick={()=>{onUse(Object.fromEntries(Object.entries(suggestions).filter(([key])=>selected.has(key as keyof WebsiteSuggestions))) as WebsiteSuggestions);setSuggestions(null);setMessage('Suggestions copied into your draft. Review and save when ready.')}}>Use selected details</button>
  </div>}
 </div>;
}
