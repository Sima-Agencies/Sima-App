'use client';
import { useState } from 'react';
import type { WebsiteProfilePreview, WebsiteSuggestions } from '../lib/website-profile';

const fields = [['name','Business name'],['tagline','Tagline'],['bio','About the business'],['location','Location'],['email','Email'],['phone','Phone'],['social','Social links'],['services','Services'],['logo','Logo'],['cover','Cover photo'],['primary','Brand colour']] as const;

export function WebsiteProfileImport({workspace,website,onUse}:{
 workspace:string;website:string;onUse:(suggestions:WebsiteSuggestions,source:string)=>void;
}) {
 const [preview,setPreview]=useState<WebsiteProfilePreview|null>(null);
 const [selected,setSelected]=useState(new Set<keyof WebsiteSuggestions>());
 const [selectedCatalogue,setSelectedCatalogue]=useState(new Set<number>());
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
   setPreview(result);setSelected(new Set(fields.filter(([key])=>Boolean(result.suggestions[key])).map(([key])=>key)));setSelectedCatalogue(new Set());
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
     }}/><span><b>{label}</b><small>{key==='logo'||key==='cover'?'Image found on your website':key==='services'&&Array.isArray(value)?value.map(item=>item.title).join(' · '):typeof value==='string'?value:Object.values(value).filter(Boolean).join(' · ')}</small>{(key==='logo'||key==='cover')&&typeof value==='string'&&<img src={value} alt={'Suggested '+label.toLowerCase()} style={{display:'block',maxWidth:key==='cover'?220:90,maxHeight:76,objectFit:'contain',marginTop:8,borderRadius:8}}/>}{key==='primary'&&typeof value==='string'&&<span aria-hidden="true" style={{display:'inline-block',width:24,height:16,background:value,marginLeft:8,border:'1px solid #ccc',borderRadius:4}}/>}</span></label>;
   })}
   {!!preview.suggestions.catalogue?.length&&<div className="website-catalogue-review"><h4>Products and services found</h4><p>These stay private until you review them. Check each offering and its listed price before adding it to My Business.</p>{preview.suggestions.catalogue.map((item,index)=><label className="check-label" key={index}><input type="checkbox" checked={selectedCatalogue.has(index)} onChange={event=>{const next=new Set(selectedCatalogue);if(event.target.checked)next.add(index);else next.delete(index);setSelectedCatalogue(next)}}/><span><b>{item.name}</b><small>{item.kind} · {item.price===undefined?'No published ZAR price — request a quote':'Listed price: '+new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(item.price)}{item.description?' · '+item.description:''}</small></span></label>)}</div>}
   <button type="button" className="btn primary" onClick={()=>{
    const chosen=Object.fromEntries(Object.entries(preview.suggestions).filter(([key])=>selected.has(key as keyof WebsiteSuggestions))) as WebsiteSuggestions;
    if(selectedCatalogue.size)chosen.catalogue=preview.suggestions.catalogue?.filter((_,index)=>selectedCatalogue.has(index));
    onUse(chosen,preview.source);setPreview(null);
   }}>{selected.size||selectedCatalogue.size?'Use selected details':'Keep website link only'}</button>
  </div>}
 </div>;
}
