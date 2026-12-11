'use client';

import {useState} from 'react';
import {ArrowUpRight, Bell, Bookmark, CalendarClock, Download, FileCheck2, Search, Sparkles} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {applicationChecks, provinces, tenderDeadline, type TenderApplication} from '../lib/tenders';
import {useTenders} from '../features/tenders/use-tenders';
import {TenderPreparation} from './tender-preparation';
import {TenderDeviceAssistant} from './tender-device-assistant';

type Props = {data:Workspace;save:(data:Workspace)=>Promise<boolean>;workspace:string;readOnly:boolean;onOpen:(view:string,tab?:string)=>void;onCreateProfile?:()=>void};
const stages = ['Prepare response','Gather documents','Review & submit'] as const;

export function TenderWorkspace({data,save,workspace,readOnly,onOpen,onCreateProfile}:Props) {
  const vm = useTenders(data,save,workspace,readOnly);
  const {selected,editor} = vm;
  const [step,setStep] = useState(0);
  const [visible,setVisible] = useState(12);

  function download() {
    if(!editor)return;
    const text=[editor.notice.reference,editor.notice.title,'Status: '+editor.status,'Deadline: '+tenderDeadline(editor.notice.closesAt),'Source: '+editor.notice.sourceUrl,'',...applicationChecks.map(c=>(editor.checks.includes(c)?'[x] ':'[ ] ')+c),'',editor.draft,'',editor.notes,'Submission reference: '+editor.submissionReference].join('\n');
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='tender-application-'+editor.id.slice(0,8)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function appendDraft(text:string) {
    if(!editor)return false;
    const draft=[editor.draft,text].filter(Boolean).join('\n\n');
    if(draft.length>16000){vm.setMessage('The combined draft exceeds 16,000 characters. Shorten your existing draft before adding the brief.');return false;}
    vm.setEditor({...editor,draft});return true;
  }
  return <section className="tender-workspace tender-search-workspace">
    <header className="tender-heading"><div><h2>Tenders</h2><p>Find open bids, check the original documents and prepare your response.</p></div><a className="btn" href="https://www.etenders.gov.za/home/opportunities" target="_blank" rel="noreferrer">Open eTenders <ArrowUpRight size={15}/></a></header>
    <nav className="view-tabs" aria-label="Tender workspace">{(['Discover','My applications','Alert settings'] as const).map(tab=><button key={tab} disabled={vm.busy} aria-current={vm.tab===tab?'page':undefined} className={vm.tab===tab?'active':''} onClick={()=>{vm.setTab(tab);vm.setMessage('');}}>{tab}{tab==='My applications'&&data.tenderApplications.length>0?' ('+data.tenderApplications.length+')':''}</button>)}</nav>
    {vm.message&&<p role="status" className="suite-notice">{vm.message}</p>}
    {vm.tab==='Discover'&&<>
      <form className="panel tender-filters" onSubmit={e=>{e.preventDefault();setVisible(12);void vm.searchNow();}}>
        <label className="field"><span>Keywords or bid reference</span><input value={vm.keywords} maxLength={600} onChange={e=>{vm.setKeywords(e.target.value);setVisible(12);}} placeholder="website, branding, ICT"/></label>
        <label className="field"><span>Province</span><select value={vm.province} onChange={e=>{vm.setProvince(e.target.value);setVisible(12);}}>{provinces.map(p=><option key={p}>{p}</option>)}</select></label>
        <button className="btn primary" disabled={vm.searching}><Search size={16}/>{vm.searching?'Searching…':'Search now'}</button>
      </form>
      <p className="muted tender-source">Separate services with commas. A province search includes national opportunities and notices with unspecified locations.</p>
      <div aria-live="polite" className="tender-search-feedback"><strong>{vm.searchStatus || (vm.feed?'Saved matches':'Loading saved notices…')}</strong>
        <span>{vm.currentLive?'Latest source check '+tenderDeadline(vm.currentLive.checkedAt):vm.feed?.checkedAt?'Saved feed checked '+tenderDeadline(vm.feed.checkedAt)+(vm.feed.partial?' · Partial coverage':''):''}</span></div>
      {vm.currentLive?.sources&&<details className="tender-sources"><summary>Official sources checked</summary>{vm.currentLive.sources.map(s=><p key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a> · {s.state==='current'?'Recently checked':s.state==='saved'?'Saved listing':'Unavailable'}{s.checkedAt?' · '+tenderDeadline(s.checkedAt):''}</p>)}</details>}
      {(vm.currentLive?.alternatives?.length||0)>0&&<section className="panel form-panel"><h3>Other open opportunities</h3><p>These notices fall outside your keywords.</p>{vm.currentLive!.alternatives!.map(n=><a key={n.id} href={n.documents[0]?.url||n.sourceUrl} target="_blank" rel="noreferrer">{n.reference} · {n.title} ↗</a>)}</section>}
      <div className="tender-discovery">
        <div className="tender-results" aria-label="Matching tenders">{vm.matches.slice(0,visible).map(n=><article key={n.id} className={'panel tender-result '+(selected?.id===n.id?'selected':'')} ><span className="tender-buyer">{n.buyer}</span><button type="button" className="text-btn tender-select" aria-pressed={selected?.id===n.id} onClick={()=>vm.setSelectedId(n.id)}>{n.title}</button><span>{n.reference} · {n.province||'Location unspecified'}</span><small><CalendarClock size={14}/>{tenderDeadline(n.closesAt)}</small><a className="tender-official" href={n.documents[0]?.url||n.sourceUrl} target="_blank" rel="noreferrer">{n.documents.length?'Open original document':'Open official listing'} <ArrowUpRight size={14}/></a></article>)}
          {!vm.matches.length&&<div className="panel form-panel"><Search size={24}/><h3>{vm.currentLive?'No open matches':'No saved matches'}</h3><p>{vm.currentLive?'Try a broader service or select All provinces.':'Search now to check the currently advertised list.'}</p></div>}
          {vm.matches.length>visible?<button className="btn" onClick={()=>setVisible(visible+12)}>Show more matches</button>:vm.currentLive&&vm.currentLive.notices.length<vm.currentLive.total?<button className="btn" disabled={vm.searching} onClick={()=>{setVisible(visible+12);void vm.searchNow(true);}}>Load more matches</button>:null}
        </div>
        {selected&&<article className="panel tender-detail" key={selected.id}><span className="eyebrow">{selected.reference}</span><h3>{selected.title}</h3><p>{selected.buyer} · {selected.province||'Location unspecified'}</p><p><strong>Closes {tenderDeadline(selected.closesAt)}</strong></p>
          <div className="button-row"><a className="btn" href={selected.documents[0]?.url||selected.sourceUrl} target="_blank" rel="noreferrer">{selected.documents.length?'Open bid document':'Open official record'} <ArrowUpRight size={16}/></a>
          {readOnly?<a className="btn" href="/login">Sign in to prepare a bid</a>:<button className="btn primary" disabled={vm.busy} onClick={()=>{setStep(0);void vm.shortlist(selected);}}><Sparkles size={16}/>Prepare with assistant</button>}</div>
          <details><summary>Notice details &amp; original links</summary>{selected.description!==selected.title&&<p>{selected.description}</p>}<p>Published {tenderDeadline(selected.publishedAt)}</p>{selected.eligibility&&<p>{selected.eligibility}</p>}{selected.submission&&<p>{selected.submission}</p>}{selected.documents.map(d=><a className="tender-document" key={d.url+d.title} href={d.url} target="_blank" rel="noreferrer"><FileCheck2 size={16}/>{d.title}<ArrowUpRight size={14}/></a>)}<a className="tender-document" href={selected.sourceUrl} target="_blank" rel="noreferrer">Official tender record <ArrowUpRight size={14}/></a></details>
        </article>}
      </div></>}
    {vm.tab==='My applications'&&<div className="tender-applications"><aside className="tender-results">{data.tenderApplications.map(a=><button key={a.id} disabled={vm.busy} className={'panel tender-result '+(editor?.id===a.id?'selected':'')} onClick={()=>{vm.setEditor(structuredClone(a));setStep(0);vm.setMessage('');}}><span className="tender-match">{a.status}</span><b>{a.notice.title}</b><span>{a.notice.reference}</span><small>{tenderDeadline(a.notice.closesAt)}</small></button>)}
      {!data.tenderApplications.length&&<div className="panel form-panel"><Bookmark size={24}/><h3>Your shortlist is empty</h3><p>Choose an open bid in Discover and select Prepare with assistant.</p><button className="btn" onClick={()=>vm.setTab('Discover')}>Find a tender</button></div>}</aside>
      {editor&&<section className="panel tender-editor"><span className="eyebrow">{editor.notice.reference}</span><h3>{editor.notice.title}</h3><p>Closes {tenderDeadline(editor.notice.closesAt)}</p>
        <nav className="tender-steps" aria-label="Application steps">{stages.map((name,i)=><button className="btn" key={name} disabled={vm.busy} aria-current={step===i?'step':undefined} onClick={()=>setStep(i)}>{i+1}. {name}</button>)}</nav>
        <fieldset disabled={readOnly||vm.busy}>
          {step===0&&<>
            <label className="field"><span>Bid requirements</span><textarea rows={4} maxLength={18000} value={editor.specification} onChange={e=>vm.setEditor({...editor,specification:e.target.value})} placeholder="Paste the scope, mandatory criteria or submission instructions from the original bid."/></label>
            {!readOnly&&<TenderDeviceAssistant key={editor.id} application={editor} data={data} disabled={vm.busy} onUse={appendDraft}/>}
            <div className="button-row">{vm.cloudReady&&<button className="btn" onClick={vm.assist}><Sparkles size={16}/>Draft with cloud AI</button>}<button className="btn" onClick={()=>{if(appendDraft(vm.makeOutline()))vm.setMessage('Response outline added. Review the placeholders and save your application.');}}><FileCheck2 size={16}/>Create response outline</button></div>
            {vm.cloudReady&&<p className="muted">Cloud AI uses your saved business details, evidence labels and pasted criteria to prepare a draft.</p>}
            <label className="field"><span>Response draft</span><textarea rows={8} maxLength={16000} value={editor.draft} onChange={e=>vm.setEditor({...editor,draft:e.target.value})}/></label>
          </>}
          {step===2&&<><h4>Final checklist</h4><div className="tender-checklist">{applicationChecks.map(c=><label key={c}><input type="checkbox" checked={editor.checks.includes(c)} onChange={e=>vm.setEditor({...editor,checks:e.target.checked?[...editor.checks,c]:editor.checks.filter(x=>x!==c)})}/>{c}</label>)}</div>
            <p>{editor.notice.submission||'Check the prescribed submission method, address and time in the original documents.'}</p>
            <a className="btn" href={editor.notice.documents[0]?.url||editor.notice.sourceUrl} target="_blank" rel="noreferrer">Open issuer instructions <ArrowUpRight size={15}/></a>
            <p className="muted">After submitting to the issuer, record the actual date and receipt below.</p>
            <div className="form-grid"><label className="field"><span>Application status</span><select value={editor.status} onChange={e=>vm.setEditor({...editor,status:e.target.value as TenderApplication['status']})}>{['Shortlisted','Preparing','Ready for review','Submitted','Awarded','Unsuccessful','Withdrawn'].map(s=><option key={s}>{s}</option>)}</select></label><label className="field"><span>Submission receipt or reference</span><input maxLength={300} value={editor.submissionReference} onChange={e=>vm.setEditor({...editor,submissionReference:e.target.value})}/></label><label className="field"><span>Submission date</span><input type="date" value={editor.submittedAt.slice(0,10)} onChange={e=>vm.setEditor({...editor,submittedAt:e.target.value})}/></label></div>
            <label className="field"><span>Internal notes</span><textarea rows={3} maxLength={4000} value={editor.notes} onChange={e=>vm.setEditor({...editor,notes:e.target.value})}/></label>
          </>}
        </fieldset>
        {step===1&&<TenderPreparation data={data} workspace={workspace} application={editor} readOnly={readOnly} onCreateProfile={onCreateProfile} onOpen={onOpen}/>}
        <div className="button-row">{step>0&&<button className="btn" disabled={vm.busy} onClick={()=>setStep(step-1)}>Back</button>}<button className="btn primary" disabled={readOnly||vm.busy} onClick={async()=>{if(await vm.persist(editor)&&step<2)setStep(step+1);}}>{step===2?'Save application':'Save & continue'}</button>{step===2&&<button className="btn" onClick={download}><Download size={15}/>Download brief</button>}</div>
      </section>}</div>}
    {vm.tab==='Alert settings'&&<section className="panel form-panel tender-settings"><Bell size={24}/><h3>Tender alerts</h3><p>{vm.unseen.length} unseen saved matches · {vm.closing.length} applications due within seven days or overdue.</p><label className="field"><span>Alert keywords</span><textarea maxLength={600} rows={2} value={vm.keywords} onChange={e=>vm.setKeywords(e.target.value)}/></label><label className="field"><span>Province</span><select value={vm.province} onChange={e=>vm.setProvince(e.target.value)}>{provinces.map(p=><option key={p}>{p}</option>)}</select></label><label className="check-label"><input type="checkbox" checked={vm.alerts} onChange={e=>vm.setAlerts(e.target.checked)}/>Show matches in Notifications</label><div className="button-row"><button className="btn primary" disabled={readOnly} onClick={vm.savePreferences}>Save alert settings</button><button className="btn" disabled={readOnly} onClick={async()=>vm.setMessage(await save({...data,tenderPreferences:{keywords:vm.keywords,province:vm.province,alertsEnabled:vm.alerts,lastSeenAt:new Date().toISOString()}})?'Current alerts marked as reviewed.':'Unable to save.')}>Mark matches reviewed</button><button className="btn" disabled={readOnly||vm.busy} onClick={()=>vm.requestFeed(true)}>{vm.busy?'Checking…':vm.feed?.partial?'Continue saved feed scan':'Refresh saved feed'}</button></div></section>}
  </section>;
}
