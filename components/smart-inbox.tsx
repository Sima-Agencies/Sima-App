'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {formatDate} from '../lib/format';
import {SmartIntake} from './smart-intake';

const providerNames={gmail:'Gmail',outlook:'Outlook',whatsapp:'WhatsApp'};
const mailboxNames=['gmail','outlook'] as const;
const resultText:Record<string,string>={
  connected:'Mailbox connected. Use Sync now to load recent messages.',declined:'Mailbox access was declined.',
  expired:'The connection request expired. Start again.',failed:'The mailbox could not be connected. Check provider setup and retry.',
  'offline-access':'The mailbox did not grant offline access. Reconnect and allow the requested read-only access.',
  'sign-in':'Sign in to SIMA and start the connection again.',invalid:'The mailbox connection could not be verified.',
  setup:'Ask the SIMA administrator to finish provider setup.',
};
type Mailbox=typeof mailboxNames[number];
type Channel=keyof typeof providerNames;
type Filter='all'|Channel|'pasted';
type Message={id:string;source:Channel;sender:string;subject:string;excerpt:string;received_at:number;source_url:string;status:string;intent:string;attachments:string[];has_media:number};
type Draft={id:string;created_at:number;status:string;excerpt:string};
type Result={
  canManage:boolean;ready:Record<Channel,boolean>;accounts:{provider:Mailbox;account_email:string;status:string;last_synced_at:number|null;last_error:string}[];
  whatsapp:{display_phone:string;status:string;last_received_at:number|null}|null;more:boolean;drafts:Draft[];messages:Message[];
};
const readable=(at:number)=>formatDate(new Date(at).toISOString().slice(0,10));
const filters:Filter[]=['all','gmail','outlook','whatsapp','pasted'];
const mailboxDefaults={folder:'',senders:'',days:14,retention:30};
const whatsappDefaults={phoneNumberId:'',wabaId:'',token:''};

export function SmartInbox({workspace,readOnly,refresh}:{workspace:string;readOnly:boolean;refresh:()=>Promise<void>}){
  const [result,setResult]=useState<Result|null>(null),[notice,setNotice]=useState(''),[pending,setPending]=useState(false);
  const [filter,setFilter]=useState<Filter>('all'),[active,setActive]=useState<Message|null>(null);
  const [settings,setSettings]=useState<Record<Mailbox,typeof mailboxDefaults>>({gmail:mailboxDefaults,outlook:mailboxDefaults});
  const [meta,setMeta]=useState(whatsappDefaults),[consent,setConsent]=useState(false),[paste,setPaste]=useState(false);
  const [draft,setDraft]=useState<Draft|null>(null),[removal,setRemoval]=useState<{key:string;label:string;operation:object}|null>(null);
  const [offset,setOffset]=useState(0),[category,setCategory]=useState('all'),[voiceDraft,setVoiceDraft]=useState('');
  const endpoint='/api/inbox?workspace='+encodeURIComponent(workspace);
  const setup=useRef<HTMLDetailsElement>(null);
  const load=useCallback(async(signal?:AbortSignal,page=0)=>{
    const response=await fetch(endpoint+'&offset='+page,{signal,cache:'no-store'});
    const data=await read(response) as Result;
    if(signal?.aborted)return;
    setResult(previous=>page&&previous?{...data,messages:[...previous.messages,...data.messages.filter(message=>!previous.messages.some(old=>old.id===message.id))]}:data);
    setOffset(page);
  },[endpoint]);
  useEffect(()=>{
    if(readOnly)return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      const url=new URL(window.location.href);
      const connected=url.searchParams.get('connection');
      if(connected){
        setNotice(resultText[connected]||'Check the mailbox connection below.');
        if(setup.current)setup.current.open=true;
        url.searchParams.delete('connection');
        window.history.replaceState(window.history.state,'',url);
      }
      void load(controller.signal).catch(error=>{if(!controller.signal.aborted)setNotice(error.message);});
    },0);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[load,readOnly]);
  async function perform(input:object,done?:string){
    if(pending)return;
    setPending(true);setNotice('');
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
      const data=await read(response) as {url?:string;revoked?:boolean};
      if(data.url){window.location.assign(data.url);return;}
      setMeta(whatsappDefaults);
      setRemoval(null);
      if(done)setNotice(done);
      await load();
    }catch(error){setNotice(error instanceof Error?error.message:'The inbox action failed.');}
    finally{setPending(false);}
  }
  async function loadPage(page:number){
    setNotice('');
    try{await load(undefined,page);}
    catch(error){setNotice(error instanceof Error?error.message:'Could not refresh the inbox.');}
  }
  async function copy(value:string){
    try{await navigator.clipboard.writeText(value);setNotice('Draft copied. Review it before sending.');}
    catch{setNotice('Select and copy the draft text.');}
  }
  const show=(source:Filter)=>{setActive(null);setPaste(false);setDraft(null);setFilter(source);};
  const categories=Array.from(new Set(result?.messages.map(item=>item.intent)||[])).sort();
  const messages=result?.messages.filter(item=>(filter==='all'||item.source===filter)&&(category==='all'||category===item.intent))||[];
  const pasted=(filter==='all'||filter==='pasted')?result?.drafts||[]:[];
  return <section className="panel smart-inbox">
    <div className="inbox-heading"><div><h1>Smart Inbox</h1><p>Review customer messages and turn them into work.</p></div>
      {!readOnly&&<div className="button-row"><button type="button" className="btn lime" onClick={()=>{setActive(null);setDraft(null);setPaste(true);}}>Paste a message</button>
        <button type="button" className="btn" onClick={()=>{if(setup.current)setup.current.open=!setup.current.open;}}>Connections</button></div>}
    </div>
    <p role="status" className="inbox-notice">{notice}</p>
    {readOnly?<p>Open an editable workspace to connect an inbox and review messages.</p>:<>
      <details ref={setup} className="inbox-connections"><summary>Mailbox and WhatsApp settings</summary>
        {result?.canManage?<><p>Read-only email access. The workspace receives sender details, subjects, previews and attachment names.</p>
          <div className="inbox-connection-grid">
          {mailboxNames.map(provider=>{
            const account=result.accounts.find(item=>item.provider===provider),values=settings[provider];
            const update=(patch:Partial<typeof mailboxDefaults>)=>setSettings(current=>({...current,[provider]:{...current[provider],...patch}}));
            return <section className="inbox-connection" key={provider}><h2>{providerNames[provider]}</h2>
              {account?<><p>{account.account_email}</p><p>{account.last_synced_at?'Last synced '+readable(account.last_synced_at):'Waiting for first sync'}</p>
                {account.last_error&&<p>{account.last_error}</p>}
                <div className="button-row">{account.status==='connected'&&<button className="btn" type="button" disabled={pending} onClick={()=>void perform({action:'sync',provider},'Sync checked. See the mailbox status below.')}>Sync now</button>}
                  <button className="btn" type="button" disabled={pending} onClick={()=>setRemoval({key:provider,label:'Disconnect '+providerNames[provider]+' and remove its imported inbox messages',operation:{action:'disconnect-mailbox',provider}})}>Disconnect</button></div>
                {removal?.key===provider&&<Removal label={removal.label} pending={pending} cancel={()=>setRemoval(null)} confirm={()=>void perform(removal.operation,provider==='outlook'?'Outlook disconnected. Manage the original grant in your Microsoft account.':'Gmail disconnected. You can manage Google access in your Google account.')}/>}
              </>:null}
              {result.ready[provider]?<details open={!account?undefined:false}><summary>{account?'Reconnect or change filters':'Connect '+providerNames[provider]}</summary>
                <form onSubmit={event=>{event.preventDefault();void perform({action:'connect-mailbox',provider,settings:values,consent:true});}}>
                  <label className="field"><span>{provider==='gmail'?'Gmail label ID':'Outlook folder ID'}</span><input value={values.folder} onChange={event=>update({folder:event.target.value})} placeholder="Inbox (default)" maxLength={200}/></label>
                  <label className="field"><span>Allowed senders or domains</span><input value={values.senders} onChange={event=>update({senders:event.target.value})} placeholder="All Inbox senders" maxLength={1500}/></label>
                  <div className="inbox-input-grid"><label className="field"><span>Look back (days)</span><input inputMode="numeric" type="number" required value={values.days} min={1} max={30} onChange={event=>update({days:Number(event.target.value)})}/></label>
                    <label className="field"><span>Keep previews (days)</span><input inputMode="numeric" type="number" required value={values.retention} min={7} max={90} onChange={event=>update({retention:Number(event.target.value)})}/></label></div>
                  <label className="check-label"><input required type="checkbox"/> Allow SIMA to import the selected messages.</label>
                  <button className="btn lime" type="submit" disabled={pending}>Continue to {providerNames[provider]}</button>
                </form>
              </details>:<p className="muted">Provider setup is required before this mailbox can connect.</p>}
            </section>;
          })}
          <section className="inbox-connection"><h2>WhatsApp Business</h2>
            {result.whatsapp?<><p>{result.whatsapp.display_phone||'Business number connected'}</p><p>{result.whatsapp.last_received_at?'Last received '+readable(result.whatsapp.last_received_at):'Waiting for the first webhook message'}</p>
              <button className="btn" type="button" disabled={pending} onClick={()=>setRemoval({key:'whatsapp',label:'Disconnect WhatsApp and remove its imported messages',operation:{action:'disconnect-whatsapp'}})}>Disconnect</button>
              {removal?.key==='whatsapp'&&<Removal label={removal.label} pending={pending} cancel={()=>setRemoval(null)} confirm={()=>void perform(removal.operation,'WhatsApp disconnected.')}/>}
              {result.whatsapp.display_phone&&<a className="btn" href={'https://wa.me/'+result.whatsapp.display_phone.replace(/\D/g,'')} target="_blank" rel="noreferrer">Open the business number in WhatsApp</a>}
            </>:null}
            {result.ready.whatsapp?<details><summary>{result.whatsapp?'Update the number':'Connect a business number'}</summary>
              <p>Use <code>/api/whatsapp/webhook</code> on this site in your Meta app. Use the verify token supplied by your SIMA administrator.</p>
              <form onSubmit={event=>{event.preventDefault();void perform({action:'configure-whatsapp',connection:meta,consent},'Business number verified. Send a test message to confirm the webhook.');}}>
                <label className="field"><span>Phone number ID</span><input required inputMode="numeric" pattern="[0-9]{7,20}" value={meta.phoneNumberId} onChange={event=>setMeta({...meta,phoneNumberId:event.target.value})}/></label>
                <label className="field"><span>Business Account ID</span><input required inputMode="numeric" pattern="[0-9]{7,20}" value={meta.wabaId} onChange={event=>setMeta({...meta,wabaId:event.target.value})}/></label>
                <label className="field"><span>Meta access token</span><input required type="password" autoComplete="off" maxLength={4000} value={meta.token} onChange={event=>setMeta({...meta,token:event.target.value})}/></label>
                <label className="check-label"><input required type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/> Import messages sent to this business number.</label>
                <button className="btn lime" type="submit" disabled={pending}>Verify and connect</button>
              </form>
            </details>:<p className="muted">Meta setup is required for a direct connection. Paste or upload a chat export to review it now.</p>}
          </section></div>
        </>:<p>{result?'The workspace owner can manage these connections.':'Loading connection settings…'}</p>}
      </details>
      {active||paste||draft?<section className="inbox-review">
        <button className="btn" type="button" onClick={()=>{setActive(null);setDraft(null);setPaste(false);}}>Back to inbox</button>
        {active&&<div><h2>{active.subject}</h2><p>{active.sender} · {readable(active.received_at)}</p><p className="inbox-excerpt">{active.excerpt||'No text preview is available.'}</p>
          {active.attachments.length>0&&<p>Attachments {active.attachments.join(', ')}</p>}
          {active.has_media===1&&(active.subject==='Voice note'?<VoiceNote id={active.id} workspace={workspace} transcript={voiceDraft} change={setVoiceDraft}/>:<p>Open the conversation in WhatsApp to check the attachment.</p>)}
          {active.source_url&&<a className="btn" href={active.source_url} target="_blank" rel="noreferrer">Open original message</a>}
          <details><summary>Reply draft</summary><ReplyDraft message={active} copy={copy}/></details>
        </div>}
        <SmartIntake key={active?.id||draft?.id||'new-paste'} workspace={workspace} readOnly={readOnly} refresh={refresh} inboundId={active?.id}
          draftId={draft?.id} voiceDraft={voiceDraft} onComplete={()=>{setActive(null);setDraft(null);setPaste(false);setNotice('Approved records created.');void load();}}/>
      </section>:<>
        <div className="inbox-toolbar">
          <div className="inbox-filters" role="group" aria-label="Message source">{filters.map(value=><button className="btn" type="button" key={value}
            aria-pressed={filter===value} onClick={()=>show(value)}>{value==='all'?'All':value==='pasted'?'Pasted':providerNames[value]}</button>)}</div>
          <label className="field"><span>Category</span><select value={category} onChange={event=>setCategory(event.target.value)}><option value="all">All categories</option>
            {categories.map(value=><option key={value} value={value}>{value.replaceAll('-',' ')}</option>)}</select></label>
          <button className="btn" type="button" onClick={()=>void loadPage(0)}>Refresh</button>
        </div>
        {!result?<p>Loading inbox…</p>:!messages.length&&!pasted.length?<p>No messages here yet. Connect a mailbox or paste a customer message.</p>:<ul className="inbox-list">
          {messages.map(message=><li key={message.id}>
            <div><b>{message.subject}</b><p>{message.sender} · {readable(message.received_at)}</p>
              <p className="inbox-meta">{providerNames[message.source]} · {message.intent.replaceAll('-',' ')}{message.status==='reviewed'?' · Records created':''}</p></div>
            <div className="button-row"><button className="btn lime" type="button" onClick={()=>{setVoiceDraft('');setActive(message);}}>{message.status==='reviewed'?'View':'Review'}</button>
              <button className="btn" type="button" onClick={()=>setRemoval({key:message.id,label:'Hide this message and future matches from this sender',operation:{action:'ignore',id:message.id}})}>Not relevant</button>
              <button className="btn" type="button" onClick={()=>setRemoval({key:message.id,label:'Delete the imported message',operation:{action:'delete',id:message.id}})}>Delete</button></div>
            {removal?.key===message.id&&<Removal label={removal.label} pending={pending} cancel={()=>setRemoval(null)} confirm={()=>void perform(removal.operation,'Inbox updated.')}/>}
          </li>)}
          {pasted.map(item=><li key={item.id}><div><b>Pasted message</b><p>{item.excerpt}</p><p>{readable(item.created_at)} · {item.status==='created'?'Records created':'Ready to review'}</p></div>
            {item.status!=='created'&&<button type="button" className="btn lime" onClick={()=>setDraft(item)}>Review</button>}</li>)}
        </ul>}
        {result?.more&&<button type="button" className="btn" onClick={()=>void loadPage(offset+30)}>Load more messages</button>}
      </>}
    </>}
  </section>;
}
async function read(response:Response):Promise<unknown>{
  const data=await response.json() as {error?:string};
  if(!response.ok)throw Error(data.error||'The inbox request failed.');
  return data;
}
function Removal({label,pending,cancel,confirm}:{label:string;pending:boolean;cancel:()=>void;confirm:()=>void}){
  return <div className="inbox-confirm"><p>{label}?</p><div className="button-row">
    <button type="button" className="btn" onClick={cancel}>Cancel</button>
    <button type="button" className="btn lime" disabled={pending} onClick={confirm}>Confirm</button>
  </div></div>;
}
function ReplyDraft({message,copy}:{message:Message;copy:(text:string)=>Promise<void>}){
  const [draft,setDraft]=useState('Hello,\n\nThank you for your message'+(message.subject==='WhatsApp message'?'':' about '+message.subject)+'.\n\n');
  return <div><label className="field"><span>Message to review</span><textarea rows={4} value={draft} onChange={event=>setDraft(event.target.value)}/></label>
    <button type="button" className="btn" onClick={()=>void copy(draft)}>Copy reply draft</button></div>;
}


function VoiceNote({id,workspace,transcript,change}:{id:string;workspace:string;transcript:string;change:(text:string)=>void}){
  const url='/api/inbox/media?workspace='+encodeURIComponent(workspace)+'&id='+encodeURIComponent(id);
  const [allowed,setAllowed]=useState(false),[pending,setPending]=useState(false),[status,setStatus]=useState('');
  async function transcribe(){
    if(!allowed||pending)return;
    setPending(true);setStatus('');
    try{
      const media=await fetch(url);
      if(!media.ok)throw Error('The WhatsApp recording is no longer available.');
      const blob=await media.blob();
      const form=new FormData();
      form.set('audio',blob,'whatsapp-voice');
      const response=await fetch('/api/ai/voice-task?workspace='+encodeURIComponent(workspace),{method:'POST',body:form});
      const value=await read(response) as {draft:{transcript:string;translation:string}};
      change([value.draft.transcript,value.draft.translation].filter(Boolean).join('\n').slice(0,4000));
      setStatus('Review the transcription before you create records.');
    }catch(error){setStatus(error instanceof Error?error.message:'The recording could not be transcribed.');}
    finally{setPending(false);}
  }
  return <div className="inbox-voice">
    <audio aria-label="WhatsApp voice note" controls preload="none" src={url}><track kind="captions"/></audio>
    <label className="check-label"><input type="checkbox" checked={allowed} onChange={event=>setAllowed(event.target.checked)}/> Allow SIMA to send this recording to its AI provider for transcription.</label>
    <button type="button" className="btn" disabled={!allowed||pending} onClick={()=>void transcribe()}>{pending?'Transcribing…':'Transcribe voice note'}</button>
    {status&&<p role="status">{status}</p>}
    <label className="field"><span>Transcript or notes</span><textarea value={transcript} maxLength={4000} rows={3} onChange={event=>change(event.target.value)}/></label>
  </div>;
}
