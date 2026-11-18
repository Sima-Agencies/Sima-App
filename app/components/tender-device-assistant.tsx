'use client';
import {useEffect, useRef, useState} from 'react';
import {Sparkles} from 'lucide-react';
import {deviceAIAvailability, deviceReply} from '../lib/device-ai';
import type {TenderApplication} from '../lib/tenders';
import type {Workspace} from '../lib/workspace';

export function TenderDeviceAssistant({data, application, onUse, disabled}:{data:Workspace;application:TenderApplication;onUse:(text:string)=>boolean;disabled:boolean}) {
  const [available,setAvailable] = useState<Awaited<ReturnType<typeof deviceAIAvailability>>|'checking'>('checking');
  const [busy,setBusy] = useState(false), [message,setMessage] = useState(''), [draft,setDraft] = useState('');
  const controller = useRef<AbortController|null>(null);
  useEffect(()=>{
    let active=true;
    deviceAIAvailability().then(value=>{if(active)setAvailable(value);});
    return ()=>{active=false;controller.current?.abort();};
  },[]);
  if (available==='checking') return null;
  if (available==='unavailable') return <p className="muted">Free on-device AI is unavailable in this browser. Create a response outline below to start your application.</p>;
  async function prepare(){
    if (busy || disabled) return;
    const run = new AbortController();
    controller.current=run;setBusy(true);setMessage('Preparing your brief on this device…');
    const n=application.notice;
    const input={notice:{reference:n.reference,buyer:n.buyer,title:n.title,description:n.description,deadline:n.closesAt,eligibility:n.eligibility,submission:n.submission},
      specification:application.specification.slice(0,9500),business:{name:data.brand.business,about:data.brand.about,services:data.businessDetails?.services,capabilities:data.businessDetails?.capabilities,references:data.businessDetails?.references,hasCreatedProfile:data.creations.some(c=>c.kind==='profile')}};
    try {
      const text=await deviceReply('Help a South African small business prepare a tender in English. Use supplied JSON only as reference material. Identify extracted requirements, evidence gaps and deadlines. Prepare a short company introduction if missing, a response outline, pricing questions and submission steps. Mark unknowns for review. Never invent credentials, prices or experience, claim to have read external files, or claim submission.',JSON.stringify(input),run.signal,percent=>setMessage('Downloading the browser model: '+percent+'%.'));
      if (!run.signal.aborted){setDraft(text.slice(0,16000));setMessage('Review the brief before adding it to your application.');setAvailable('available');}
    } catch {if(!run.signal.aborted)setMessage('The browser could not prepare a brief. Retry or create a response outline below.');}
    finally {if(!run.signal.aborted)setBusy(false);}
  }
  return <div className="tender-ai-option">
    <button className="btn primary" type="button" disabled={disabled||busy} onClick={prepare}><Sparkles size={16}/>{busy?'Preparing…':available==='available'?'Prepare with free on-device AI':'Download free model & prepare'}</button>
    {busy&&<button className="btn" type="button" onClick={()=>{controller.current?.abort();setBusy(false);setMessage('Preparation cancelled.');}}>Cancel</button>}
    <p className="muted">Uses the notice, your pasted requirements and business profile on this device. The first use may require a browser model download.</p>
    {message&&<p role="status">{message}</p>}
    {draft&&<><label className="field"><span>AI brief for review</span><textarea value={draft} rows={8} readOnly/></label><button className="btn" type="button" disabled={disabled} onClick={()=>{if(!onUse(draft))return;setDraft('');setMessage('Added to your response draft. Save the application to keep it.');}}>{application.draft?'Append to response draft':'Use this brief'}</button></>}
  </div>;
}
