'use client';
import {afterMount} from '../../components/after-mount';
import {useEffect,useRef,useState} from 'react';
import type {Workspace} from '../../lib/workspace';
import type {TenderSearchResult} from '../../lib/tender-search';
import type {TenderFeed} from '../../lib/tender-feed';
import {applicationOutline,defaultTenderKeywords,isOpenTender,matchTender,tenderApplicationSchema,tenderPreferencesSchema,type TenderApplication,type TenderNotice} from '../../lib/tenders';

export function useTenders(data:Workspace,save:(data:Workspace)=>Promise<boolean>,workspace:string,readOnly:boolean){
 const [now]=useState(Date.now);
 const [feed,setFeed]=useState<TenderFeed|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [keywords,setKeywords]=useState(data.tenderPreferences.keywords||defaultTenderKeywords(data));
 const [province,setProvince]=useState(data.tenderPreferences.province),[alerts,setAlerts]=useState(data.tenderPreferences.alertsEnabled);
 const [selectedId,setSelectedId]=useState(''),[tab,setTab]=useState<'Discover'|'My applications'|'Alert settings'>('Discover');
 const [editor,setEditor]=useState<TenderApplication|null>(null);
 const suffix=workspace?'?workspace='+encodeURIComponent(workspace):'';
 const [live,setLive]=useState<(TenderSearchResult & {q:string;province:string})|null>(null);
 const [searching,setSearching]=useState(false), [searchStatus,setSearchStatus]=useState('');
 const [cloudReady,setCloudReady]=useState(false);
 const searchRequest=useRef<AbortController|null>(null);
 const currentLive=live?.q===keywords.trim()&&live.province===province?live:null;
 async function requestFeed(refresh=false){
  if(refresh)setBusy(true);
  try {
    const r=await fetch('/api/tenders'+suffix,{method:refresh?'POST':'GET'});
    const value=await r.json() as TenderFeed;
    if(!r.ok)throw Error(value.error||'Unable to load saved tenders.');
    setFeed(value);
    if(refresh)setMessage(value.error||(value.partial?'Partial scan saved. More notices remain.':'Saved feed checked.'));
  }catch(e){setMessage(e instanceof Error?e.message:'Unable to load the saved feed.');}
  finally{if(refresh)setBusy(false);}
 }
 useEffect(()=>afterMount(()=>{void requestFeed();},()=>searchRequest.current?.abort()),[workspace]);
 useEffect(()=>{
   if(readOnly)return;
   let active=true;
   fetch('/api/ai/chat').then(async r=>{if(r.ok){const value=await r.json() as {configured?:boolean};if(active)setCloudReady(!!value.configured);}}).catch(()=>{});
   return ()=>{active=false;};
 },[readOnly]);
 function resetSearch(){
   searchRequest.current?.abort();
   setSearching(false);setLive(null);setSearchStatus('');setSelectedId('');
 }
 async function searchNow(more=false) {
   searchRequest.current?.abort();
   const request=new AbortController();searchRequest.current=request;
   const q=keywords.trim();
   const offset=more&&currentLive?currentLive.notices.length:0;
   setSearching(true);setSearchStatus(offset?'Loading more matches…':'Checking eTenders and relevant government buyers…');
   let settled=false;
   const params=new URLSearchParams({q,province,offset:String(offset)});
   // Show previously indexed matches while a cold live request is reaching the issuer.
   if(!offset)void fetch('/api/tenders/search?'+params+'&saved=1',{signal:request.signal,cache:'no-store'}).then(async response=>{
     if(!response.ok)return;
     const previous=await response.json() as TenderSearchResult;
     if(!settled&&!request.signal.aborted)setLive({...previous,q,province});
   }).catch(()=>{});
   try{
     const r=await fetch('/api/tenders/search?'+params,{signal:request.signal,cache:'no-store'});
     const result=await r.json() as TenderSearchResult & {error?:string;liveUnavailable?:boolean};
     if(!r.ok)throw Error(result.error||'National Treasury search is unavailable.');
     if(request.signal.aborted)return;
     settled=true;
     const notices=offset&&currentLive?[...new Map([...currentLive.notices,...result.notices].map(n=>[n.id,n])).values()]:result.notices;
     setLive({...result,q,province,notices});
     if(!offset)setSelectedId('');
     setSearchStatus(result.total+' open '+(result.total===1?'match':'matches')+'. '+(result.liveUnavailable?'Live sources unavailable. Showing dated saved listings.':result.partial?'Some sources have partial or saved coverage.':'Official sources checked.'));
   } catch {if(!request.signal.aborted)setSearchStatus('Live search failed. Showing the last available matches. Confirm dates with the issuer.');}
   finally {settled=true;if(!request.signal.aborted)setSearching(false);}
 }
 const savedMatches=(feed?.notices||[]).filter(n=>isOpenTender(n)&&matchTender(n,keywords,province).matches).sort((a,b)=>matchTender(b,keywords,province).score-matchTender(a,keywords,province).score||a.closesAt.localeCompare(b.closesAt));
 const matches=currentLive?currentLive.notices.filter(n=>isOpenTender(n)):savedMatches;
 const selected=matches.find(n=>n.id===selectedId)||matches[0];
 async function persist(application:TenderApplication){
  if(readOnly)return false;if(application.status==='Submitted'&&(!application.submittedAt||!application.submissionReference.trim())){setMessage('Record the actual submission date and receipt/reference before marking Submitted.');return false;}const parsed=tenderApplicationSchema.safeParse(application);if(!parsed.success){setMessage('Review the application fields and text lengths.');return false;}
  if(!data.tenderApplications.some(a=>a.id===application.id)&&data.tenderApplications.length>=100){setMessage('This workspace has reached its 100-application limit.');return false;}
  const next=data.tenderApplications.some(a=>a.id===application.id)?data.tenderApplications.map(a=>a.id===application.id?parsed.data:a):[...data.tenderApplications,parsed.data];
  if(await save({...data,tenderApplications:next})){setEditor(parsed.data);setMessage('Application saved.');return true;}setMessage('Unable to save. Please retry.');return false;
 }
 async function shortlist(notice:TenderNotice){
  const existing=data.tenderApplications.find(a=>a.notice.id===notice.id||(a.notice.reference.trim().toLowerCase()===notice.reference.trim().toLowerCase()&&a.notice.buyer.trim().toLowerCase()===notice.buyer.trim().toLowerCase()));if(existing){setEditor(structuredClone(existing));setTab('My applications');return;}
  const application=tenderApplicationSchema.parse({id:crypto.randomUUID(),notice,createdAt:new Date().toISOString()});
  if(await persist(application))setTab('My applications');
 }
 async function savePreferences(){
  const preferences=tenderPreferencesSchema.parse({keywords,province,alertsEnabled:alerts,lastSeenAt:data.tenderPreferences.lastSeenAt});
  setMessage(await save({...data,tenderPreferences:preferences})?'Tender matching and alert preferences saved.':'Unable to save preferences.');
 }
 async function assist(){
  if(!editor||readOnly)return;if(!await persist(editor))return;
  setBusy(true);try{const r=await fetch('/api/tenders/assist'+suffix,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({applicationId:editor.id})});const v=await r.json() as {text:string;error?:string};if(!r.ok)throw Error(v.error||'Unable to prepare draft.');if(editor.draft.length+v.text.length+(editor.draft?2:0)>16000)throw Error('The combined draft exceeds 16,000 characters. Shorten the existing draft and retry.');setEditor({...editor,draft:[editor.draft,v.text].filter(Boolean).join('\n\n')});setMessage('AI preparation brief is ready for review. Save it when you are happy with it.');}catch(e){setMessage(e instanceof Error?e.message:'AI assistant unavailable. Use Create response outline to continue.');}finally{setBusy(false);}
 }
 function makeOutline(){return editor?applicationOutline(data,editor):'';}
 const unseen=savedMatches.filter(n=>!data.tenderPreferences.lastSeenAt||n.publishedAt>data.tenderPreferences.lastSeenAt);
 const closing=data.tenderApplications.filter(a=>!['Submitted','Awarded','Unsuccessful','Withdrawn'].includes(a.status)&&a.notice.closesAt&&Date.parse(a.notice.closesAt)-now<7*86400000);
 return {feed,busy,message,setMessage,currentLive,searching,searchStatus,searchNow,cloudReady,keywords,setKeywords:(v:string)=>{resetSearch();setKeywords(v);},province,setProvince:(v:string)=>{resetSearch();setProvince(v);},alerts,setAlerts,selected,setSelectedId,tab,setTab,editor,setEditor,matches,unseen,closing,requestFeed,persist,shortlist,savePreferences,assist,makeOutline};
}
