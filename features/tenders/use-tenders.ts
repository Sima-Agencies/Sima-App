'use client';
import {useEffect,useState} from 'react';
import type {Workspace} from '../../lib/workspace';
import type {TenderFeed} from '../../lib/tender-feed';
import {applicationOutline,defaultTenderKeywords,isOpenTender,matchTender,tenderApplicationSchema,tenderPreferencesSchema,type TenderApplication,type TenderNotice} from '../../lib/tenders';

export function useTenders(data:Workspace,save:(data:Workspace)=>Promise<boolean>,workspace:string,readOnly:boolean){
 const [feed,setFeed]=useState<TenderFeed|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [keywords,setKeywords]=useState(data.tenderPreferences.keywords||defaultTenderKeywords(data));
 const [province,setProvince]=useState(data.tenderPreferences.province),[alerts,setAlerts]=useState(data.tenderPreferences.alertsEnabled);
 const [selectedId,setSelectedId]=useState(''),[tab,setTab]=useState<'Discover'|'My applications'|'Alert settings'>('Discover');
 const [editor,setEditor]=useState<TenderApplication|null>(null);
 const suffix=workspace?'?workspace='+encodeURIComponent(workspace):'';
 async function requestFeed(refresh=false){
  setBusy(true);try{const r=await fetch('/api/tenders'+suffix,{method:refresh?'POST':'GET'});const value=await r.json() as TenderFeed & {error?:string};if(!r.ok)throw Error(value.error||'Unable to load tenders.');setFeed(value);if(refresh)setMessage(value.partial?'Scan saved. More notices remain; select Continue scan to load the next batch.':'Tender feed checked and saved.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to load tenders.');}finally{setBusy(false);}
 }
 useEffect(()=>{void requestFeed();},[]);
 const matches=(feed?.notices||[]).filter(n=>isOpenTender(n)&&matchTender(n,keywords,province).matches).sort((a,b)=>matchTender(b,keywords,province).score-matchTender(a,keywords,province).score||a.closesAt.localeCompare(b.closesAt));
 const selected=matches.find(n=>n.id===selectedId)||matches[0];
 async function persist(application:TenderApplication){
  if(readOnly)return false;if(application.status==='Submitted'&&(!application.submittedAt||!application.submissionReference.trim())){setMessage('Record the actual submission date and receipt/reference before marking Submitted.');return false;}const parsed=tenderApplicationSchema.safeParse(application);if(!parsed.success){setMessage('Review the application fields and text lengths.');return false;}
  if(!data.tenderApplications.some(a=>a.id===application.id)&&data.tenderApplications.length>=100){setMessage('This workspace has reached its 100-application limit.');return false;}
  const next=data.tenderApplications.some(a=>a.id===application.id)?data.tenderApplications.map(a=>a.id===application.id?parsed.data:a):[...data.tenderApplications,parsed.data];
  if(await save({...data,tenderApplications:next})){setEditor(parsed.data);setMessage('Application saved.');return true;}setMessage('Unable to save. Please retry.');return false;
 }
 async function shortlist(notice:TenderNotice){
  const existing=data.tenderApplications.find(a=>a.notice.id===notice.id);if(existing){setEditor(structuredClone(existing));setTab('My applications');return;}
  const application=tenderApplicationSchema.parse({id:crypto.randomUUID(),notice,createdAt:new Date().toISOString()});
  if(await persist(application))setTab('My applications');
 }
 async function savePreferences(){
  const preferences=tenderPreferencesSchema.parse({keywords,province,alertsEnabled:alerts,lastSeenAt:data.tenderPreferences.lastSeenAt});
  setMessage(await save({...data,tenderPreferences:preferences})?'Tender matching and alert preferences saved.':'Unable to save preferences.');
 }
 async function assist(){
  if(!editor||readOnly)return;if(!await persist(editor))return;
  setBusy(true);try{const r=await fetch('/api/tenders/assist'+suffix,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({applicationId:editor.id})});const v=await r.json() as {text:string;error?:string};if(!r.ok)throw Error(v.error||'Unable to prepare draft.');setEditor({...editor,draft:v.text.slice(0,16000)});setMessage('AI preparation brief is ready for review. Save it when you are happy with it.');}catch(e){setMessage(e instanceof Error?e.message:'AI assistant unavailable. Use Create response outline to continue.');}finally{setBusy(false);}
 }
 function outline(){if(editor)setEditor({...editor,draft:applicationOutline(data,editor),status:'Preparing'});}
 const unseen=matches.filter(n=>!data.tenderPreferences.lastSeenAt||n.publishedAt>data.tenderPreferences.lastSeenAt);
 const closing=data.tenderApplications.filter(a=>!['Submitted','Awarded','Unsuccessful','Withdrawn'].includes(a.status)&&a.notice.closesAt&&Date.parse(a.notice.closesAt)-Date.now()<7*86400000);
 return {feed,busy,message,setMessage,keywords,setKeywords,province,setProvince,alerts,setAlerts,selected,setSelectedId,tab,setTab,editor,setEditor,matches,unseen,closing,requestFeed,persist,shortlist,savePreferences,assist,outline};
}
