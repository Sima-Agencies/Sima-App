'use client';
import {useEffect,useState} from 'react';
import {Bell,ExternalLink,Mail,MapPin,Phone,RefreshCw,UserPlus} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {crmDealSchema} from '../lib/crm';
import {mergeLeadMatches,type Prospect} from '../lib/lead-notifier';
import {prospectCities,prospectTypes} from '../lib/prospect-categories';

export function LeadsNotifier({data,save,readOnly,onOpen,onViewLead,onCreateProposal}:{data:Workspace;save:(next:Workspace)=>Promise<boolean>;readOnly:boolean;onOpen:(view:string,tab?:string)=>void;onViewLead?:()=>void;onCreateProposal?:(customerId:string)=>void}){
 const settings=data.leadNotifier;
 const [city,setCity]=useState<string>(settings.city),[type,setType]=useState<string>(settings.type),[keyword,setKeyword]=useState(settings.keyword||data.publicProfile.services?.[0]?.title||data.products.find(item=>item.active)?.name||''),[intentOnly,setIntentOnly]=useState(settings.intentOnly);
 const [busy,setBusy]=useState(false),[adding,setAdding]=useState(''),[message,setMessage]=useState(''),[visible,setVisible]=useState(8),[alerts,setAlerts]=useState(false),[contactableOnly,setContactableOnly]=useState(false);
 useEffect(()=>{setCity(settings.city);setType(settings.type);setKeyword(settings.keyword||data.publicProfile.services?.[0]?.title||data.products.find(item=>item.active)?.name||'');setIntentOnly(settings.intentOnly)},[settings.city,settings.type,settings.keyword,settings.intentOnly]);
 useEffect(()=>{try{setAlerts(localStorage.getItem('sima-browser-alerts')==='on')}catch{}},[]);
 async function check(nextCity=city,nextType=type,automatic=false){
  if(readOnly){setMessage('Sign in to save and check your own Leads Notifier.');return}
  setBusy(true);setMessage('');
  try{
   const params=new URLSearchParams({city:nextCity,type:nextType,keyword,mode:intentOnly?'intent':'directory'});
   const response=await fetch('/api/prospects?'+params,{cache:'no-store'});
   const result=await response.json() as {prospects?:Prospect[],error?:string};if(!response.ok)throw Error(result.error||'Listings are unavailable.');
   const changed=nextCity!==settings.city||nextType!==settings.type||keyword!==settings.keyword||intentOnly!==settings.intentOnly;
   const base=changed?{...settings,seenIds:[],unreadIds:[],matches:[]}:settings;
   const {newCount,...updated}=mergeLeadMatches({...base,city:nextCity as typeof settings.city,type:nextType as typeof settings.type,keyword,intentOnly,enabled:true},result.prospects||[]);
   if(!await save({...data,leadNotifier:updated}))throw Error('The search completed but the matches could not be saved. Please retry.');
   setMessage(`${newCount} new ${newCount===1?'match':'matches'} among ${(result.prospects||[]).length} ${intentOnly?'published requests':'public business listings'}.${automatic?' Daily check complete.':''}`);
   if(newCount&&alerts&&typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification(`${newCount} potential customers found`,{body:'Review them in Sales → Leads Notifier.',icon:'/assets/bird.svg'});
  }catch(error){setMessage(error instanceof Error?error.message:'Could not search public listings.')}finally{setBusy(false)}
 }
 async function turnOff(){if(readOnly)return;setBusy(true);const ok=await save({...data,leadNotifier:{...settings,enabled:false}});setBusy(false);setMessage(ok?'Daily checks are off. Saved matches remain here.':'Could not update this setting.')}
 async function markReviewed(){if(readOnly)return;setBusy(true);const ok=await save({...data,leadNotifier:{...settings,unreadIds:[]}});setBusy(false);setMessage(ok?'All matches marked reviewed.':'Could not update the matches.')}
 async function addLead(item:Prospect,proposal=false){if(readOnly)return;setAdding(item.id);setMessage('');try{
  const existing=data.contacts.find(c=>c.name.trim().toLowerCase()===item.name.toLowerCase()||(item.email&&c.email.toLowerCase()===item.email.toLowerCase()));
  if(existing){if(proposal)onCreateProposal?.(existing.id);else{setMessage('This business is already in your customer records.');onViewLead?.()}return}
  if(data.contacts.length>=500||(data.crmDeals?.length||0)>=500)throw Error('Your sales records are full.');
  const id=crypto.randomUUID(),contact={id,name:item.name,company:item.name,email:item.email,phone:item.phone,address:[item.address,city].filter(Boolean).join(', ')},deal=crmDealSchema.parse({id:crypto.randomUUID(),title:(item.evidence||'Contact '+item.name).slice(0,200),contactId:id,stage:'New lead',source:item.source==='public-request'?'Published buyer request':'Leads Notifier · OpenStreetMap',notes:`Source: ${item.mapUrl}${item.evidence?'\nBuyer request: '+item.evidence:''}${item.website?'\nWebsite: '+item.website:''}`,createdAt:new Date().toISOString()});
  const next={...data,contacts:[...data.contacts,contact],crmDeals:[...(data.crmDeals||[]),deal],leadNotifier:{...settings,unreadIds:settings.unreadIds.filter(value=>value!==item.id)}};
  if(!await save(next))throw Error('Could not save this lead.');setMessage(item.name+' added to your sales pipeline.');if(proposal)onCreateProposal?.(id);
 }catch(error){setMessage(error instanceof Error?error.message:'Could not add this lead.')}finally{setAdding('')}}
 async function toggleAlerts(){if(alerts){localStorage.removeItem('sima-browser-alerts');setAlerts(false);return}if(typeof Notification==='undefined'){setMessage('This browser does not support alerts.');return}const permission=await Notification.requestPermission();if(permission==='granted'){localStorage.setItem('sima-browser-alerts','on');setAlerts(true)}else setMessage('Browser alerts were not allowed. Matches will still appear here.')}
 const relevant=settings.matches.filter(item=>intentOnly?item.source==='public-request':item.source==='directory');
 const unread=new Set(settings.unreadIds.filter(id=>relevant.some(item=>item.id===id)));
 const contactable=relevant.filter(item=>Boolean(item.phone.trim()||item.email.trim()));
 const shownMatches=contactableOnly?contactable:relevant;
 return <div className="leads-notifier">
  <section className="panel notifier-intro"><div><span className="eyebrow">FIND YOUR NEXT CUSTOMER</span><h2>Find leads</h2><p>Start with published requests for what you sell. Every match links to the buyer's original notice. Use directory browsing separately for exploratory prospecting.</p></div><Bell size={32}/></section>
  <section className="panel notifier-step"><h3>What are you looking for?</h3><div className="form-grid"><label className="field"><span>Service or product phrase</span><input value={keyword} maxLength={100} placeholder="e.g. graphic design" onChange={event=>setKeyword(event.target.value)}/></label><label className="field"><span>Lead source</span><select value={intentOnly?'intent':'directory'} onChange={event=>{setIntentOnly(event.target.value==='intent');setContactableOnly(false)}}><option value="intent">Published buyer requests</option><option value="directory">Explore public business listings</option></select></label></div><p className="muted">Published requests show clear buying intent. Directory listings are possible customers only; they have not asked for your services. The fit score reflects phrase match, deadline and contact availability, not a predicted conversion rate.</p></section>
  <section className="panel notifier-step"><div className="notifier-step-heading"><div><span className="eyebrow">STEP 1</span><h3>Set your search</h3><p>Checks run when you open your workspace, at most once every 24 hours. No messages are sent to prospects.</p></div><span className="notifier-state">{settings.enabled?'Daily checks on':'Checks off'}</span></div><div className="form-grid"><label className="field"><span>Location</span><select value={city} onChange={event=>setCity(event.target.value)}>{Object.keys(prospectCities).map(value=><option key={value}>{value}</option>)}</select></label><label className="field"><span>Business type</span><select value={type} onChange={event=>setType(event.target.value)}>{Object.entries(prospectTypes).map(([key,item])=><option value={key} key={key}>{item.label}</option>)}</select></label></div><div className="button-row"><button className="btn lime" disabled={busy||readOnly} onClick={()=>void check()}><Bell size={16}/>{busy?'Checking…':settings.enabled?'Save and check':'Turn on and check'}</button>{settings.enabled&&<button className="btn" disabled={busy||readOnly} onClick={()=>void turnOff()}>Turn off</button>}<button className="btn" disabled={busy||readOnly||!settings.enabled} onClick={()=>void check()}><RefreshCw size={16}/>Check now</button></div><button className="text-btn" onClick={()=>void toggleAlerts()}>{alerts?'Turn browser alerts off':'Enable browser alerts'}</button>{message&&<p role="status" className="suite-notice">{message}</p>}</section>
  <section className="panel notifier-step">
   <div className="notifier-step-heading"><div><span className="eyebrow">STEP 2</span><h3>{intentOnly?'Review buyer requests':'Explore business listings'}</h3><p>{unread.size} new · {relevant.length} saved matches · {contactable.length} with a phone or email{settings.lastCheck?' · checked '+new Date(settings.lastCheck).toLocaleDateString('en-ZA'):''}</p></div>{unread.size>0&&<button className="btn small" disabled={busy||readOnly} onClick={()=>void markReviewed()}>Mark reviewed</button>}</div>
   {relevant.length>0&&<button className="btn small" aria-pressed={contactableOnly} onClick={()=>{setContactableOnly(value=>!value);setVisible(8)}}>{contactableOnly?'Show all matches':'Show only matches with contact details'}</button>}
   {relevant.length===0?<p className="notifier-empty">No {intentOnly?'published requests':'business listings'} saved for these criteria. Set your search above and check again.</p>:shownMatches.length===0?<p className="notifier-empty">These matches do not include a phone number or email. Show all matches to open their original sources.</p>:<div className="notifier-grid">{shownMatches.slice(0,visible).map(item=>{
    const existing=data.contacts.some(c=>c.name.trim().toLowerCase()===item.name.toLowerCase()||(item.email&&c.email.toLowerCase()===item.email.toLowerCase()));
    const phone=item.phone.replace(/[^\d+]/g,'');
    return <article className="notifier-result" key={item.id}>
     <div className="notifier-result-heading"><h4>{item.name}</h4>{unread.has(item.id)&&<span>New</span>}</div>
     <p><MapPin size={14}/>{item.address||'South Africa'}{item.source==='public-request'&&<> · Published request · Fit {item.fitScore}/100</>}</p>
     {item.evidence&&<p className="notifier-evidence"><strong>Buyer asks for:</strong> {item.evidence}</p>}
     {item.closesAt&&<p className="muted">Closes {new Date(item.closesAt).toLocaleDateString('en-ZA')}</p>}
     <div className="notifier-contact">{phone&&<a href={'tel:'+phone}><Phone size={14}/>{item.phone}</a>}{item.email&&<a href={'mailto:'+item.email}><Mail size={14}/>{item.email}</a>}{!phone&&!item.email&&<span>No phone or email published. Open the original source for application details.</span>}</div>
     <div className="button-row"><a className="btn small" href={item.mapUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>View</a>{phone&&<a className="btn small" href={'tel:'+phone}>Call</a>}{item.email&&<a className="btn small" href={'mailto:'+item.email}>Email</a>}{item.website&&<a className="btn small" href={item.website} target="_blank" rel="noopener noreferrer">Website</a>}{item.socials.map(social=><a className="btn small" key={social.label} href={social.url} target="_blank" rel="noopener noreferrer">{social.label}</a>)}{existing?<button className="btn small" onClick={()=>onViewLead?onViewLead():onOpen('crm','Leads')}>Open lead</button>:<button className="btn small primary" disabled={readOnly||adding===item.id} onClick={()=>void addLead(item)}><UserPlus size={14}/>{adding===item.id?'Adding…':'Add to leads'}</button>}{onCreateProposal&&<button className="btn small" disabled={readOnly||adding===item.id} onClick={()=>void addLead(item,true)}>Start AI-assisted proposal</button>}</div>
    </article>;
   })}</div>}
   {shownMatches.length>visible&&<button className="btn" onClick={()=>setVisible(n=>n+8)}>Show more matches</button>}
   <p className="notifier-credit">{readOnly?'These five businesses are fictional demonstration records.':intentOnly?'Buyer requests come from public procurement notices. Open the original notice to verify the deadline, eligibility and contact details.':'Business directory data © OpenStreetMap contributors. A listing does not establish buying intent.'} {!intentOnly&&<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">About map data</a>}</p>
  </section>
 </div>
}
