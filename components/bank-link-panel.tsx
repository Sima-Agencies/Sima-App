'use client';
import {afterMount} from './after-mount';
import {useCallback,useEffect,useState} from 'react';
import {Landmark} from 'lucide-react';
import {bankTransactionKey,type BankTransaction} from '../lib/reconciliation';
import {money} from '../lib/workspace';

type Stage = {state:'idle'|'unavailable'|'starting'|'pending'|'ready'|'oversized';reference?:string;url?:string;rows?:BankTransaction[];excluded?:number;message?:string};
type Props = {workspace:string;demo:boolean;readOnly:boolean;rows:BankTransaction[];onApprove:(entries:BankTransaction[])=>Promise<boolean>};

function newEntries(imported:BankTransaction[],saved:BankTransaction[]) {
  const ids = new Set(saved.map(row=>row.id));
  const otherSources = new Map<string,number>();
  for(const row of saved.filter(row=>!row.id.startsWith('banklink-'))){
    const key=bankTransactionKey(row);
    otherSources.set(key,(otherSources.get(key)||0)+1);
  }
  return imported.filter(row=>{
    if(ids.has(row.id))return false;
    ids.add(row.id);
    const key=bankTransactionKey(row),count=otherSources.get(key)||0;
    if(!count)return true;
    otherSources.set(key,count-1);
    return false;
  });
}
export function BankLinkPanel({workspace,demo,readOnly,rows,onApprove}:Props){
  const [stage,setStage]=useState<Stage|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [days,setDays]=useState(7),[page,setPage]=useState(0);
  const permitted=!readOnly&&!demo;
  const endpoint='/api/finance/bank-link'+(workspace?'?workspace='+encodeURIComponent(workspace):'');
  const request=useCallback(async(action?:object,signal?:AbortSignal):Promise<Stage>=>{
    const response=await fetch(endpoint,{method:action?'POST':'GET',cache:'no-store',signal,
      ...(action?{headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}:{})});
    const result=await response.json() as Stage & {error?:string};
    if(!response.ok)throw Error(result.error||result.message||'Could not reach banking. Try again.');
    return result as Stage;
  },[endpoint]);
  useEffect(()=>{
    const controller=new AbortController();
    const cancel=afterMount(()=>{
    setStage(null);setPage(0);setMessage('');
    if(!permitted)return;
    void request(undefined,controller.signal).then(s=>{if(!controller.signal.aborted)setStage(s)}).catch(()=>{
      if(!controller.signal.aborted)setMessage('Could not check the bank connection. Try again.');
    });
    });
    return ()=>{cancel();controller.abort()};
  },[request,permitted]);
  async function act(action?:object){
    setBusy(true);setMessage('');
    try{const next=await request(action);setStage(next);setPage(0);}
    catch(error){setMessage(error instanceof Error?error.message:'Could not reach banking.');}
    finally{setBusy(false);}
  }
  const entries=newEntries(stage?.rows||[],rows);
  async function approve(){
    if(!stage?.reference||!entries.length||rows.length+entries.length>2000)return;
    setBusy(true);setMessage('');
    try{
      if(!await onApprove(entries))throw Error('Could not save the import. Your preview is still available.');
      try{setStage(await request({action:'discard',reference:stage.reference}));setMessage('Bank entries saved for matching.');}
      catch{setMessage('Entries saved. Refresh the preview to close it.');}
    }catch(error){setMessage(error instanceof Error?error.message:'Could not import entries.');}
    finally{setBusy(false);}
  }
  return <section className="panel form-panel" aria-label="Bank connection"><h3><Landmark size={18}/> Bank connection</h3>
    {!permitted?<p>{demo?'Live bank access is available in your own business workspace.':'A workspace owner or editor can import bank entries.'}</p>:<>
      {!stage&&!message&&<p role="status">Checking bank connection…</p>}
      {stage?.state==='unavailable'&&<p>{stage.message}</p>}
      {stage?.state==='idle'&&<><p>Use Banklink to share one statement period. You choose your bank and approve access on its hosted consent page.</p>
        <label className="field"><span>Statement period</span><select value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option></select></label>
        <button type="button" className="btn primary" disabled={busy} onClick={()=>act({action:'start',days,consent:true})}>Start bank consent</button></>}
      {stage?.state==='starting'&&<p>Preparing your consent link. Check again shortly.</p>}
      {stage?.state==='pending'&&<><p>Open Banklink to approve. When you return, refresh to see your statement preview.</p>{stage.url&&<a className="btn primary" href={stage.url}>Continue to Banklink ↗</a>}</>}
      {stage?.state==='oversized'&&<p>This statement exceeds 2,000 transactions. Discard it and choose a shorter period or import a CSV.</p>}
      {stage?.state==='ready'&&<><p>{entries.length} new ZAR {entries.length===1?'entry':'entries'} ready for review. {stage.excluded?stage.excluded+' unsupported entries were excluded.':''}</p>
        <div className="business-expansion-table">{entries.slice(page*10,page*10+10).map(row=><div key={row.id}><span><b>{row.description}</b><small>{row.date} · {row.reference||'No reference'}</small></span><strong>{money(row.amount)}</strong></div>)}</div>
        {entries.length>10&&<div className="button-row"><button type="button" className="btn" disabled={busy||page===0} onClick={()=>setPage(page-1)}>Previous</button><button type="button" className="btn" disabled={busy||(page+1)*10>=entries.length} onClick={()=>setPage(page+1)}>Next</button></div>}
        {rows.length+entries.length>2000?<p>This import exceeds the 2,000-entry workspace limit.</p>:entries.length>0&&<button type="button" className="btn primary" disabled={busy} onClick={approve}>Approve and save {entries.length} {entries.length===1?'entry':'entries'}</button>}</>}
      {(stage?.state==='pending'||stage?.state==='starting'||(!stage&&message))&&<button type="button" className="btn" disabled={busy} onClick={()=>act()}>Refresh connection</button>}
      {stage?.reference&&<button type="button" className="btn" disabled={busy} onClick={()=>act({action:'discard',reference:stage.reference})}>Discard import</button>}
      {message&&<p role="status">{message}</p>}
    </>}
  </section>;
}
