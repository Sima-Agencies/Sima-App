'use client';
import {useState} from 'react';
import type {Extraction} from '../lib/intake/message';
import {formatDate,formatMoney} from '../lib/format';

type Review={id:string;extraction:Extraction;sourceText?:string};
const actions=['lead','job','task','expense'] as const;
const actionLabels={lead:'Lead',job:'Job card',task:'Task',expense:'Expense draft'};
type Action=typeof actions[number];
const empty={title:'',customerName:'',phone:'',email:'',due:'',amount:''};

export function SmartIntake({workspace,readOnly,refresh,inboundId,draftId,voiceDraft,initialText='',onComplete}:{workspace:string;readOnly:boolean;refresh:()=>Promise<void>;inboundId?:string;draftId?:string;voiceDraft?:string;initialText?:string;onComplete?:()=>void}){
 const [text,setText]=useState(initialText),[consent,setConsent]=useState(false),[review,setReview]=useState<Review|null>(null);
 const [selected,setSelected]=useState<Action[]>([]),[draft,setDraft]=useState(empty),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const endpoint='/api/smart-intake?workspace='+encodeURIComponent(workspace);
 async function request(input:object){
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  const result=await response.json() as {error?:string};
  if(!response.ok)throw Error(result.error||'Unable to complete this action.');
  return result;
 }
 async function analyse(){
  if(!consent||readOnly||busy||(!inboundId&&!draftId&&text.trim().length<3))return;
  setBusy(true);setMessage('');
  try{
   const result=await request(inboundId?{operation:'analyse-inbound',id:inboundId,consent,voiceDraft}:draftId?{operation:'analyse-draft',id:draftId,consent}:{operation:'analyse',text,consent}) as unknown as Review;
   const extraction=result.extraction;
   setReview(result);
   if(result.sourceText)setText(result.sourceText);
   setSelected(extraction.intent==='supplier-invoice'?['expense']:extraction.intent==='order'?['job']:extraction.intent==='task'||extraction.intent==='tender'||extraction.intent==='payment'?['task']:['lead']);
   setDraft({
    ...empty,title:'',
    customerName:extraction.customer.name,phone:extraction.customer.phone,email:extraction.customer.email,
    due:extraction.dates.length===1?extraction.dates[0].value:'',
    amount:extraction.amounts.length===1?String(extraction.amounts[0].value):'',
   });
  }catch(error){setMessage(error instanceof Error?error.message:'Unable to review this message.')}
  finally{setBusy(false)}
 }
 async function create(){
  if(readOnly||busy||!review||!selected.length)return;
  setBusy(true);setMessage('');
  try{
   await request({operation:'create',id:review.id,choices:selected.map(action=>({...draft,action,amount:draft.amount?Number(draft.amount):undefined}))});
   await refresh();
   setReview(null);setText('');setSelected([]);
   setMessage('Approved records created. Find leads in Sales, jobs and tasks in Work, and expenses in Finance.');
   onComplete?.();
  }catch(error){setMessage(error instanceof Error?error.message:'Unable to create the selected records.')}
  finally{setBusy(false)}
 }
 async function discard(){
  if(!review||busy)return;
  setBusy(true);
  try{
   await request({operation:'discard',id:review.id});
   setReview(null);setText('');setMessage('Source message removed.');
  }catch(error){setMessage(error instanceof Error?error.message:'Could not remove the message.')}
  finally{setBusy(false)}
 }
 return <section className="panel form-panel smart-intake">
  <h2>{inboundId?'Review inbox message':'Smart intake'}</h2>
  {!inboundId&&<p>Paste a customer message or upload an exported WhatsApp text file. Review the details before you create records.</p>}
  {!inboundId&&<p className="muted">For personal WhatsApp conversations, use copy and paste or an exported chat file.</p>}
  {message&&<p role="status">{message}</p>}
  {!review?<form onSubmit={event=>{event.preventDefault();void analyse()}}>
   {!inboundId&&!draftId&&<><label className="field"><span>Message or conversation</span><textarea rows={8} maxLength={20000} required value={text} disabled={busy||readOnly} onChange={event=>setText(event.target.value)}/></label>
   <label className="field"><span>Upload a text export</span><input type="file" accept=".txt,text/plain" disabled={busy||readOnly} onChange={async event=>{
    const file=event.target.files?.[0];if(!file)return;
    if(file.size>80000){setMessage('Choose a smaller text export or paste the relevant messages.');return;}
    try{const content=await file.text();if(content.length>20000){setMessage('This conversation is too long. Paste the relevant section.');return;}setText(content);}
    catch{setMessage('This text export could not be opened.')}
   }}/></label></>}
   <label className="check-label"><input type="checkbox" required checked={consent} disabled={readOnly} onChange={event=>setConsent(event.target.checked)}/> I may use this message for business records. SIMA keeps message text for the configured retention period.</label>
   <div className="button-row"><button className="btn lime" type="submit" disabled={readOnly||busy||!consent||(!inboundId&&!draftId&&text.trim().length<3)}>{busy?'Reading message…':'Review message'}</button></div>
  </form>:<div className="smart-intake-review">
   <section><h2>Message evidence</h2>
    <p>{review.extraction.intent.replaceAll('-',' ')} · Review suggested details</p>
    <ul>{review.extraction.evidence.map(row=><li key={row.line}><small>Line {row.line}</small><blockquote>{row.text}</blockquote></li>)}</ul>
    {review.extraction.amounts.map((item,index)=><p key={index}>{formatMoney(item.value)} · Line {item.evidence.line}</p>)}
    {review.extraction.dates.map((item,index)=><p key={index}>{formatDate(item.value)} · Line {item.evidence.line}</p>)}
    <details><summary>Original thread</summary><pre>{text}</pre></details>
   </section>
   <form onSubmit={event=>{event.preventDefault();void create()}}>
    <h2>Records to create</h2>
    <div className="button-row">{actions.map(action=><label className="check-label" key={action}><input type="checkbox" checked={selected.includes(action)} onChange={event=>setSelected(event.target.checked?[...selected,action]:selected.filter(item=>item!==action))}/>{actionLabels[action]}</label>)}</div>
    <label className="field"><span>Title <small>Needs your input</small></span><input required minLength={2} maxLength={150} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
    <label className="field"><span>Customer name</span><input maxLength={120} value={draft.customerName} onChange={event=>setDraft({...draft,customerName:event.target.value})}/></label>
    <label className="field"><span>Email</span><input type="email" maxLength={160} value={draft.email} onChange={event=>setDraft({...draft,email:event.target.value})}/></label>
    <label className="field"><span>Phone</span><input type="tel" maxLength={40} value={draft.phone} onChange={event=>setDraft({...draft,phone:event.target.value})}/></label>
    <label className="field"><span>Date</span><input type="date" required={selected.includes('expense')} value={draft.due} onChange={event=>setDraft({...draft,due:event.target.value})}/></label>
    {selected.includes('expense')&&<label className="field"><span>Amount in ZAR</span><input type="number" required min=".01" step=".01" value={draft.amount} onChange={event=>setDraft({...draft,amount:event.target.value})}/></label>}
    <div className="button-row"><button className="btn lime" type="submit" disabled={busy||!selected.length}>Create selected</button><button className="btn" type="button" disabled={busy} onClick={()=>void discard()}>Delete source message</button></div>
   </form>
  </div>}
 </section>;
}
