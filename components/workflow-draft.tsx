'use client';
import {afterMount} from './after-mount';
import {useRef,useState,useEffect} from 'react';
import {Sparkles} from 'lucide-react';
import {isDraftKind,draftFields} from '../lib/draft-workflows';

type Props={kind:string;context:string;readOnly:boolean;onUse?:(value:Record<string,string>)=>void};
const labels:Record<string,string>={nextAction:'Next action',cta:'Call to action'};
export function WorkflowDraft({kind,context,readOnly,onUse}:Props){
  const [brief,setBrief]=useState(''),[draft,setDraft]=useState<Record<string,string>|null>(null);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>afterMount(()=>{
    setDraft(null);setBusy(false);setMessage('');
  },()=>pending.current?.abort()),[context,kind]);
  if(readOnly||!isDraftKind(kind))return null;
  async function generate(){
    if(!isDraftKind(kind))return;
    const run=new AbortController();pending.current?.abort();pending.current=run;
    setBusy(true);setDraft(null);setMessage('');
    try{
      const response=await fetch('/api/ai/workflow',{method:'POST',headers:{'Content-Type':'application/json'},signal:run.signal,body:JSON.stringify({kind,context,brief})});
      const result=await response.json() as {error?:string;draft?:Record<string,string>};
      const fieldsReturned=result.draft||{};
      if(!response.ok)throw Error(result.error||'AI drafting is unavailable.');
      const fields=Object.keys(draftFields[kind]);
      const valid=Object.fromEntries(fields.filter(k=>typeof fieldsReturned[k]==='string'&&fieldsReturned[k].trim()).map(k=>[k,fieldsReturned[k]]));
      if(!Object.keys(valid).length)throw Error('No draft returned. Add more detail and try again.');
      if(!run.signal.aborted)setDraft(valid);
    }catch(error){if(!run.signal.aborted)setMessage(error instanceof Error?error.message:'AI drafting is unavailable.');}
    finally{if(!run.signal.aborted)setBusy(false);}
  }
  return <details className="panel form-panel"><summary><Sparkles aria-hidden="true" size={16}/> {kind==='followups'?'AI follow-up plan':'Draft with SIMA AI'}</summary>
    <p className="muted">{kind==='email'?'The selected message is sent to the cloud assistant when you generate a draft.':kind==='followups'?'Review suggested priorities based on your activated rules and recent actions.':'Describe the outcome, audience or tone. Review the wording before adding it to your design.'}</p>
    <label className="field"><span>{kind==='email'?'Summary focus (optional)':'Brief'}</span><textarea value={brief} maxLength={1500} rows={2} onChange={e=>{setBrief(e.target.value);setDraft(null);}} disabled={busy}/></label>
    {context.length>14000&&<p>Shorten the source to 14,000 characters for AI drafting.</p>}
    <button type="button" className="btn" disabled={busy||context.length>14000||(!context.trim()&&!brief.trim())||(kind==='email'&&!context.trim())} onClick={generate}>{busy?'Drafting…':'Generate draft'}</button>
    {message&&<p role="status">{message}</p>}{draft&&<div aria-live="polite">{Object.entries(draft).map(([key,value])=><div key={key}><b>{labels[key]||key[0].toUpperCase()+key.slice(1)}</b><p style={{whiteSpace:'pre-wrap'}}>{value}</p></div>)}{onUse&&<button type="button" className="btn" onClick={()=>{onUse(draft);setDraft(null);}}>Use in form</button>}</div>}
  </details>;
}
