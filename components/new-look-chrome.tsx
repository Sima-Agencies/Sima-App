'use client';
import {ArrowLeft,Bell,Menu,Search,Sparkles} from 'lucide-react';
import {coreAreaFor,coreNavigation,viewLabel,type WorkspaceView} from '../lib/workspace-navigation';
const itemTab=(item:object):string|undefined=>'tab' in item&&typeof item.tab==='string'?item.tab:undefined;

type Props={view:WorkspaceView;tab:string;businessName:string;businessLogo:string;onOpen:(view:string,tab?:string)=>void;onMenu:()=>void;onAI:()=>void};
export function NewLookChrome({view,tab,businessName,businessLogo,onOpen,onMenu,onAI}:Props){
 const active=coreAreaFor(view,tab);
 const area=coreNavigation.find(item=>item.id===active);
 const title=viewLabel(view);
 return <div className="new-look-chrome">
  <div className="new-look-topline">
   <button className="new-look-logo" type="button" onClick={()=>onOpen('home')} aria-label="SIMA Home"><img src="/assets/sima-logo.png" alt="Sima Digital Agencies"/><span>BUSINESS HUB</span></button>
   <nav className="new-look-primary" aria-label="Main sections">
    <button type="button" onClick={()=>onOpen('home')}>Home</button>
    {coreNavigation.map(item=><button type="button" key={item.id} className={active===item.id?'active':''} aria-current={active===item.id?'page':undefined} onClick={()=>onOpen(item.view,itemTab(item.items[0]))}>{item.label}</button>)}
   </nav>
   <div className="new-look-top-actions"><button type="button" className="new-look-round new-look-menu" onClick={onMenu} aria-label="All workspace pages"><Menu size={20}/></button><button type="button" className="new-look-round" onClick={()=>onOpen('search')} aria-label="Search workspace"><Search size={20}/></button><button type="button" className="new-look-round" onClick={()=>onOpen('notifications')} aria-label="Notifications"><Bell size={20}/></button><button type="button" className="new-look-round new-look-ai" onClick={onAI} aria-label="Ask SIMA AI"><Sparkles size={20}/></button><button type="button" className="new-look-avatar" onClick={()=>onOpen('profile')} aria-label="My Business">{businessLogo?<img src={businessLogo} alt=""/>:<span>{businessName.trim().slice(0,2).toUpperCase()||'SB'}</span>}</button></div>
  </div>
  {area&&<nav className="new-look-secondary" aria-label={area.label+' pages'}>{area.id==='finance'&&<button type="button" className={tab==='Overview'?'active':''} aria-current={tab==='Overview'?'page':undefined} onClick={()=>onOpen('finance','Overview')}>Overview</button>}{area.items.map(item=>{const destinationTab=itemTab(item);const selected=item.view===view&&(destinationTab?destinationTab===tab:!tab||view!==area.view);return <button type="button" key={item.view+item.label} className={selected?'active':''} aria-current={selected?'page':undefined} onClick={()=>onOpen(item.view,destinationTab)}>{item.label}</button>})}{area.id==='finance'&&<button type="button" className={tab==='Analysis & pricing'?'active':''} aria-current={tab==='Analysis & pricing'?'page':undefined} onClick={()=>onOpen('finance','Analysis & pricing')}>Analysis</button>}</nav>}
  <div className="new-look-context"><div><button className="new-look-back" type="button" onClick={()=>onOpen('home')} aria-label="Back to Home"><ArrowLeft size={20}/></button><div><span className="new-look-kicker">{area?.label||'SIMA BUSINESS HUB'}</span><h1>{view==='finance'&&tab?tab:view==='crm'&&tab?tab:view==='operations'&&tab?tab:title}</h1></div></div></div>
 </div>
}
