'use client';
import {useState} from 'react';
import {ArrowUpRight,Sparkles} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {generateBrandStarter} from '../lib/brand-starter';

export function BrandStarterPack({data,save,readOnly,onOpen}:{data:Workspace;save:(next:Workspace)=>Promise<boolean>;readOnly:boolean;onOpen:()=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const ready=['brand-starter-card','brand-starter-social','brand-starter-flyer','brand-starter-poster','brand-starter-profile'].every(id=>data.creations.some(item=>item.id===id));
 async function generate(){setBusy(true);setMessage('');try{const next=generateBrandStarter(data);setMessage(await save(next)?'Five branded drafts saved. Review and edit them in Creations.':'The drafts could not be saved.');}catch(error){setMessage(error instanceof Error?error.message:'Could not prepare the brand kit.');}finally{setBusy(false)}}
 return <section className="panel form-panel brand-starter-pack"><div className="section-heading"><div><span className="eyebrow">ONE-CLICK BRAND STARTER</span><h3>Put your brand to work.</h3><p>Prepare a business card, social introduction, flyer, poster and company profile from your saved identity. Your invoice default uses your brand colours when it has not been set yet.</p></div><Sparkles size={25}/></div><div className="button-row"><button className="btn primary" disabled={readOnly||busy} onClick={()=>void generate()}>{busy?'Preparing…':ready?'Refresh starter drafts':'Create starter drafts'}</button>{ready&&<button className="btn" onClick={onOpen}>Review drafts <ArrowUpRight size={15}/></button>}</div><p className="muted">These are editable drafts. Check the wording before sharing or printing.</p>{message&&<p role="status" className="suite-notice">{message}</p>}</section>;
}
