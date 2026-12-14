'use client';
import {useState} from 'react';
import {Bell,Menu,Plus,Search,Sparkles,X} from 'lucide-react';
import {PushControl} from './push-control';
import {ThemeControl} from './theme-control';
import {PhoneAppLink} from './phone-app';
import {coreAreaFor,coreNavigation,homeNavigation,primaryNavigation,viewLabel,type WorkspaceView} from '../lib/workspace-navigation';

const itemTab=(item:object):string|undefined=>'tab' in item&&typeof item.tab==='string'?item.tab:undefined;
type Props={view:WorkspaceView;tab:string;businessName:string;businessLogo:string;onOpen:(view:string,tab?:string)=>void;onQuickAdd:()=>void;onAI:()=>void;isAdmin:boolean;restricted:boolean};

export function NewLookChrome({view,tab,businessName,businessLogo,onOpen,onQuickAdd,onAI,isAdmin,restricted}:Props){
 const [actionsOpen,setActionsOpen]=useState(false),[accountOpen,setAccountOpen]=useState(false);
 const active=coreAreaFor(view,tab);
 const area=coreNavigation.find(item=>item.id===active);
 const open=(destination:string,destinationTab?:string)=>{setActionsOpen(false);setAccountOpen(false);onOpen(destination,destinationTab)};
 const quickAdd=()=>{setActionsOpen(false);setAccountOpen(false);onQuickAdd()};
 return <header className="new-look-chrome" id="workspace-toolbar">
  <div className="new-look-topline">
   <button className="new-look-logo" type="button" onClick={()=>open(homeNavigation.view)} aria-label="SIMA Home"><img src="/assets/sima-logo.png" alt="Sima Digital Agencies"/><span>BUSINESS HUB</span></button>
   <nav className="new-look-primary" aria-label="Main sections">{primaryNavigation.map(item=>{
    const selected=item.id===(active||(view==='home'?'home':null));
    const first=item.items[0];
    return <button type="button" key={item.id} className={selected?'active':''} aria-current={selected?'page':undefined} onClick={()=>open(item.view,first?itemTab(first):undefined)}>{item.label}</button>;
   })}</nav>
   <div className="new-look-top-actions"><ThemeControl compact/>
    <button type="button" className="new-look-round new-look-menu" onClick={()=>{setActionsOpen(!actionsOpen);setAccountOpen(false)}} aria-label="More actions" aria-expanded={actionsOpen}>{actionsOpen?<X size={20}/>:<Menu size={20}/>}</button>
    <button type="button" className="new-look-round new-look-quick" onClick={quickAdd} aria-label="Quick add"><Plus size={21}/></button>
    <button type="button" className="new-look-round" onClick={()=>open('search')} aria-label="Search workspace"><Search size={20}/></button>
    <button type="button" className="new-look-round" onClick={()=>open('notifications')} aria-label="Notifications"><Bell size={20}/></button>
    <button type="button" className="new-look-round new-look-ai" onClick={onAI} aria-label="Ask SIMA AI"><Sparkles size={20}/></button>
    <button type="button" className="new-look-avatar" onClick={()=>{setAccountOpen(!accountOpen);setActionsOpen(false)}} aria-label="Account and business menu" aria-expanded={accountOpen}>{businessLogo?<img src={businessLogo} alt=""/>:<span>{businessName.trim().slice(0,2).toUpperCase()||'SB'}</span>}</button>
   </div>
  </div>
  {actionsOpen&&<nav className="new-look-dropdown new-look-actions-menu" aria-label="More workspace actions"><button onClick={quickAdd}>Quick add</button><button onClick={()=>open('desk')}>Help Desk</button><button onClick={()=>open('profile','Overview')}>Profile</button><PhoneAppLink/>{isAdmin&&<a href="/admin">SIMA Admin</a>}</nav>}
  {accountOpen&&<nav className="new-look-dropdown new-look-account-menu" aria-label="Account actions">{coreNavigation.filter(item=>['profile','operations','grow'].includes(item.id)).map(item=><button key={item.id} onClick={()=>open(item.view,'Overview')}>{item.label}</button>)}<a href="/account-recovery?action=request-verification">Verify account email</a><button onClick={quickAdd}>Quick add</button><button onClick={()=>open('desk')}>Help Desk</button><button onClick={()=>open('profile','Overview')}>Profile</button><PhoneAppLink/>{isAdmin&&<a href="/admin">SIMA Admin</a>}<PushControl/><a href="/api/login/logout">Sign out</a></nav>}
  {!restricted&&<nav className="new-look-secondary" aria-label={(area?.label||homeNavigation.label)+' pages'}>{area?.items.map(item=>{const destinationTab=itemTab(item);const selected=item.view===view&&(destinationTab?destinationTab===tab:!tab||view!==area.view);return <button type="button" key={item.view+item.label} className={selected?'active':''} aria-current={selected?'page':undefined} onClick={()=>open(item.view,destinationTab)}>{item.label}</button>})}</nav>}
  <button type="button" className="back-to-top" onClick={()=>{window.scrollTo({top:0,behavior:'smooth'});document.querySelector('.content')?.scrollTo({top:0,behavior:'smooth'})}} aria-label="Back to top">↑</button>{view!=='home'&&<div className="new-look-context"><div><span className="new-look-kicker">{area?.label||'SIMA BUSINESS HUB'}</span><h1>{view==='finance'&&tab?tab:view==='crm'&&tab?tab:view==='operations'&&tab?tab:viewLabel(view)}</h1></div></div>}
 </header>;
}
