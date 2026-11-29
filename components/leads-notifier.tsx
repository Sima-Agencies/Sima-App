'use client';
import {useEffect,useRef,useState} from 'react';
import {Bell,ExternalLink,Mail,MapPin,Phone,RefreshCw,UserPlus} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {crmDealSchema} from '../lib/crm';
import {leadCheckDue,mergeLeadMatches,type Prospect} from '../lib/lead-notifier';
import {prospectCities,prospectTypes} from '../lib/prospect-categories';

export function LeadsNotifier({data,save,readOnly,onOpen}:{data:Workspace;save:(next:Workspace)=>Promise<boolean>;readOnly:boolean;onOpen:(view:string,tab?:string)=>void}){
 const settings=data.leadNotifier;
 const [city,setCity]=useState<string>(settings.city),[type,setType]=useState<string>(settings.type);
 const [busy,setBusy]=useState(false),[adding,setAdding]=useState(''),[message,setMessage]=useState(''),[visible,setVisible]=useState(8),[alerts,setAlerts]=useState(false);
 const checked=useRef(false);
 useEffect(()=>{setCity(settings.city);setType(settings.type)},[settings.city,settings.type]);
 useEffect(()=>{try{setAlerts(localStorage.getItem('sima-browser-alerts')==='on')}catch{}},[]);
 useEffect(()=>{if(!checked.current&&!readOnly&&leadCheckDue(settings)){checked.current=true;void check(settings.city,settings.type,true)}},[readOnly,settings.enabled,settings.lastCheck]);
 async function check(nextCity=city,nextType=type,automatic=false){
  if(readOnly){setMessage('Sign in to save and check your own Leads Notifier.');return}
  setBusy(true);setMessage('');
  try{
   const response=await fetch('/api/prospects?city='+encodeURIComponent(nextCity)+'&type='+encodeURIComponent(nextType),{cache:'no-store'});
   const result=await response.json() as {prospects?:Prospect[],error?:string};if(!response.ok)throw Error(result.error||'Listings are unavailable.');
   const changed=nextCity!==settings.city||nextType!==settings.type;
   const base=changed?{...settings,seenIds:[],unreadIds:[],matches:[]}:settings;
   const {newCount,...updated}=mergeLeadMatches({...base,city:nextCity as typeof settings.city,type:nextType as typeof settings.type,enabled:true},result.prospects||[]);
   if(!await save({...data,leadNotifier:updated}))throw Error('The search completed but the matches could not be saved. Please retry.');
   setMessage(`${newCount} new ${newCount===1?'listing':'listings'} among ${(result.prospects||[]).length} public businesses.${automatic?' Daily check complete.':''}`);
   if(newCount&&alerts&&typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification(`${newCount} potential customers found`,{body:'Review them in Sales → Leads Notifier.',icon:'/assets/bird.svg'});
  }catch(error){setMessage(error instanceof Error?error.message:'Could not search public listings.')}finally{setBusy(false)}
 }
 async function turnOff(){if(readOnly)return;setBusy(true);const ok=await save({...data,leadNotifier:{...settings,enabled:false}});setBusy(false);setMessage(ok?'Daily checks are off. Saved matches remain here.':'Could not update this setting.')}
 async function markReviewed(){if(readOnly)return;setBusy(true);const ok=await save({...data,leadNotifier:{...settings,unreadIds:[]}});setBusy(false);setMessage(ok?'All matches marked reviewed.':'Could not update the matches.')}
 async function addLead(item:Prospect){if(readOnly)return;setAdding(item.id);setMessage('');try{
  const existing=data.contacts.find(c=>c.name.trim().toLowerCase()===item.name.toLowerCase()||(item.email&&c.email.toLowerCase()===item.email.toLowerCase()));
  if(existing){setMessage('This business is already in your customer records.');return}
  if(data.contacts.length>=500||(data.crmDeals?.length||0)>=500)throw Error('Your sales records are full.');
  const id=crypto.randomUUID(),contact={id,name:item.name,company:item.name,email:item.email,phone:item.phone,address:[item.address,city].filter(Boolean).join(', ')},deal=crmDealSchema.parse({id:crypto.randomUUID(),title:'Contact '+item.name,contactId:id,stage:'New lead',source:'Leads Notifier · OpenStreetMap',notes:`Public listing: ${item.mapUrl}${item.website?'\nWebsite: '+item.website:''}`,createdAt:new Date().toISOString()});
  const next={...data,contacts:[...data.contacts,contact],crmDeals:[...(data.crmDeals||[]),deal],leadNotifier:{...settings,unreadIds:settings.unreadIds.filter(value=>value!==item.id)}};
  if(!await save(next))throw Error('Could not save this lead.');setMessage(item.name+' added to your sales pipeline.');
 }catch(error){setMessage(error instanceof Error?error.message:'Could not add this lead.')}finally{setAdding('')}}
 async function toggleAlerts(){if(alerts){localStorage.removeItem('sima-browser-alerts');setAlerts(false);return}if(typeof Notification==='undefined'){setMessage('This browser does not support alerts.');return}const permission=await Notification.requestPermission();if(permission==='granted'){localStorage.setItem('sima-browser-alerts','on');setAlerts(true)}else setMessage('Browser alerts were not allowed. Matches will still appear here.')}
 const unread=new Set(settings.unreadIds);
 return <div className="leads-notifier">
  <section className="panel notifier-intro"><div><span className="eyebrow">FIND YOUR NEXT CUSTOMER</span><h2>Leads Notifier</h2><p>Choose an area and business type. Review public listings, then decide who to call, email or add to Sales.</p></div><Bell size={32}/></section>
  <section className="panel notifier-step"><div className="notifier-step-heading"><div><span className="eyebrow">STEP 1</span><h3>Set your search</h3><p>Checks run when you open Leads Notifier, at most once every 24 hours. No messages are sent to prospects.</p></div><span className="notifier-state">{settings.enabled?'Daily checks on':'Checks off'}</span></div><div className="form-grid"><label className="field"><span>Location</span><select value={city} onChange={event=>setCity(event.target.value)}>{Object.keys(prospectCities).map(value=><option key={value}>{value}</option>)}</select></label><label className="field"><span>Business type</span><select value={type} onChange={event=>setType(event.target.value)}>{Object.entries(prospectTypes).map(([key,item])=><option value={key} key={key}>{item.label}</option>)}</select></label></div><div className="button-row"><button className="btn lime" disabled={busy||readOnly} onClick={()=>void check()}><Bell size={16}/>{busy?'Checking…':settings.enabled?'Save and check':'Turn on and check'}</button>{settings.enabled&&<button className="btn" disabled={busy||readOnly} onClick={()=>void turnOff()}>Turn off</button>}<button className="btn" disabled={busy||readOnly||!settings.enabled} onClick={()=>void check()}><RefreshCw size={16}/>Check now</button></div><button className="text-btn" onClick={()=>void toggleAlerts()}>{alerts?'Turn browser alerts off':'Enable browser alerts'}</button>{message&&<p role="status" className="suite-notice">{message}</p>}</section>
  <section className="panel notifier-step"><div className="notifier-step-heading"><div><span className="eyebrow">STEP 2</span><h3>Review potential customers</h3><p>{unread.size} new · {settings.matches.length} saved matches{settings.lastCheck?' · checked '+new Date(settings.lastCheck).toLocaleDateString('en-ZA'):''}</p></div>{unread.size>0&&<button className="btn small" disabled={busy||readOnly} onClick={()=>void markReviewed()}>Mark reviewed</button>}</div>{settings.matches.length===0?<p className="notifier-empty">No matches saved yet. Set a search above and run the first check.</p>:<div className="notifier-grid">{settings.matches.slice(0,visible).map(item=>{const existing=data.contacts.some(c=>c.name.trim().toLowerCase()===item.name.toLowerCase()||(item.email&&c.email.toLowerCase()===item.email.toLowerCase()));const phone=item.phone.replace(/[^\d+]/g,'');return <article className="notifier-result" key={item.id}><div className="notifier-result-heading"><h4>{item.name}</h4>{unread.has(item.id)&&<span>New</span>}</div><p><MapPin size={14}/>{item.address||city}</p><div className="button-row"><a className="btn small" href={item.mapUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>View</a>{phone&&<a className="btn small" href={'tel:'+phone}><Phone size={14}/>Call</a>}{item.email&&<a className="btn small" href={'mailto:'+item.email}><Mail size={14}/>Email</a>}{item.website&&<a className="btn small" href={item.website} target="_blank" rel="noopener noreferrer">Website</a>}{item.socials.map(social=><a className="btn small" key={social.label} href={social.url} target="_blank" rel="noopener noreferrer">{social.label}</a>)}{existing?<button className="btn small" onClick={()=>onOpen('crm','Pipeline')}>Open lead</button>:<button className="btn small primary" disabled={readOnly||adding===item.id} onClick={()=>void addLead(item)}><UserPlus size={14}/>{adding===item.id?'Adding…':'Add to leads'}</button>}</div></article>})}</div>}{settings.matches.length>visible&&<button className="btn" onClick={()=>setVisible(n=>n+8)}>Show more matches</button>}<p className="notifier-credit">{readOnly?'These five businesses are fictional demonstration records.':'Public listing data © OpenStreetMap contributors. Verify details before contacting anyone.'} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">About map data</a></p></section>
 </div>
}
