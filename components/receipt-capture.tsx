'use client';
import {useState} from 'react';
import {Camera,ReceiptText} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {operatingRecordSchema} from '../lib/business-records';

export function ReceiptCapture({data,workspace,save,readOnly}:{data:Workspace,workspace:string,save:(w:Workspace)=>Promise<boolean>,readOnly:boolean}){
 const [file,setFile]=useState<File|null>(null),[merchant,setMerchant]=useState(''),[amount,setAmount]=useState(''),[date,setDate]=useState(new Date().toISOString().slice(0,10)),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();if(!file||readOnly)return;setBusy(true);setMessage('');try{
  if(file.size>8000000)throw Error('Choose a receipt photo smaller than 8 MB.');
  const form=new FormData();form.set('file',file);form.set('category','Documents');
  const response=await fetch('/api/vault?workspace='+encodeURIComponent(workspace),{method:'POST',body:form});
  const result=await response.json() as {error?:string,file?:{id:string,name:string}};
  if(!response.ok||!result.file)throw Error(result.error||'Unable to upload receipt.');
  const url=new URL('/api/vault/'+encodeURIComponent(result.file.id),location.origin);url.searchParams.set('workspace',workspace);
  const record=operatingRecordSchema.parse({id:crypto.randomUUID(),kind:'expense',title:merchant.trim(),body:[note.trim(),'Receipt: '+result.file.name].filter(Boolean).join('\n'),amount:Number(amount),date,status:'active',url:url.href,createdAt:new Date().toISOString()});
  if(!await save({...data,operatingRecords:[...(data.operatingRecords||[]),record]}))throw Error('Receipt saved in Assets, but the expense record could not be saved. Open Assets to find the photo.');
  setFile(null);setMerchant('');setAmount('');setNote('');setMessage('Receipt and linked expense saved. Review the amount and tax treatment before using financial reports.');
 }catch(error){setMessage(error instanceof Error?error.message:'Unable to save receipt.')}finally{setBusy(false)}}
 return <section className="panel form-panel"><div className="section-heading"><div><span className="eyebrow">CAPTURE ON THE GO</span><h2>Photograph a receipt</h2><p>Save the original privately and connect it to an expense. Enter the amount yourself so it can be checked against the receipt.</p></div><Camera size={27}/></div><form onSubmit={submit}><fieldset disabled={busy||readOnly}><div className="form-grid"><label>Supplier or merchant<input required maxLength={200} value={merchant} onChange={e=>setMerchant(e.target.value)} placeholder="Where did you spend?"/></label><label>Amount paid (ZAR)<input required type="number" min="0.01" max="1000000000000" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Date<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label className="upload-button btn"><Camera size={16}/> Take photo or choose file<input required type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>setFile(e.target.files?.[0]||null)}/></label></div>{file&&<p>{file.name} · {(file.size/1000).toFixed(0)} KB</p>}<label>Notes<textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="What was this expense for?"/></label><button className="btn primary" type="submit"><ReceiptText size={16}/>{busy?'Saving…':'Save receipt & expense'}</button></fieldset>{readOnly&&<p>Sign in to a business workspace to save a receipt.</p>}{message&&<p role="status">{message}</p>}</form></section>;
}
