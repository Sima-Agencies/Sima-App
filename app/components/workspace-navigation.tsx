'use client';
import {CustomizableBlock} from './workspace-layout';
import {useEffect,useState} from 'react';
import {Home,BriefcaseBusiness,Palette,Compass,Building2,ChevronDown,Plus,Handshake,ReceiptText,UsersRound} from 'lucide-react';
import {coreNavigation,coreAreaFor,type WorkspaceView,type CoreArea} from '../lib/workspace-navigation';
const icons:Record<CoreArea,typeof Home>={create:Palette,finance:ReceiptText,sales:UsersRound,operations:BriefcaseBusiness,grow:Compass};
export function WorkspaceNavigation({view,tab='',restricted,onOpen,onCreate}:{view:WorkspaceView,tab?:string,restricted:boolean,onOpen:(v:string,tab?:string)=>void,onCreate:()=>void}){
 const deskActive=['desk','connect'].includes(view)||(view==='projects'&&tab==='Sima projects');
 const area=coreAreaFor(view,tab),[expanded,setExpanded]=useState<CoreArea|null>(area);
 useEffect(()=>{setExpanded(deskActive?null:area)},[area,deskActive]);
 return <nav className="workspace-navigation" aria-label="Business areas">
  {!restricted&&<button className={'nav-standalone '+(view==='home'?'selected':'')} onClick={()=>onOpen('home')}><Home size={20}/><span>Home</span></button>}
  {!restricted&&coreNavigation.map(group=>{const Icon=icons[group.id],active=area===group.id&&!deskActive;return <CustomizableBlock id={'nav.'+group.id} title={group.label} view={group.view} key={group.id} className="nav-custom-block"><div className={'nav-area '+(active?'current':'')} key={group.id}><div className="nav-area-heading"><button aria-current={view===group.view?'page':undefined} className={active?'selected':''} onClick={()=>{setExpanded(group.id);onOpen(group.view)}} title={group.description}><Icon size={20}/><span>{group.label}</span></button><button className="nav-expander" aria-label={(expanded===group.id?'Collapse ':'Expand ')+group.label} aria-expanded={expanded===group.id} onClick={()=>setExpanded(expanded===group.id?null:group.id)}><ChevronDown size={15}/></button></div>{expanded===group.id&&<div className="nav-area-children">{group.items.map(item=><button key={item.label} className={view===item.view&&(!('tab' in item)||tab===item.tab)?'active':''} onClick={()=>onOpen(item.view,'tab' in item?item.tab:undefined)}>{item.label}</button>)}</div>}</div></CustomizableBlock>})}
  <div className="nav-global-actions">{!restricted&&<button className="nav-create" onClick={onCreate}><Plus size={19}/><span>Quick add</span><small>+</small></button>}<button className={deskActive?'selected':''} onClick={()=>onOpen('desk')}><Handshake size={19}/><span>Help Desk</span></button>{!restricted&&<button className={view==='profile'?'selected':''} onClick={()=>onOpen('profile')}><Building2 size={19}/><span>Business profile</span></button>}</div>
 </nav>;
}
export function MobileWorkspaceNavigation({view,tab='',restricted,onOpen,onCreate,onMenu}:{view:WorkspaceView,tab?:string,restricted:boolean,onOpen:(v:string)=>void,onCreate:()=>void,onMenu:()=>void}){
 const area=coreAreaFor(view,tab);
 return <nav className="mobile-workspace-nav" aria-label="Mobile business navigation">{restricted?<button onClick={()=>onOpen('desk')}><Handshake size={20}/><span>Help Desk</span></button>:<><button className={view==='home'?'active':''} onClick={()=>onOpen('home')}><Home size={20}/><span>Home</span></button><button className={area==='finance'?'active':''} onClick={()=>onOpen('finance')}><ReceiptText size={20}/><span>Finance</span></button><button className="mobile-create" onClick={onCreate}><Plus size={23}/><span>Create</span></button><button className={area==='sales'?'active':''} onClick={()=>onOpen('crm')}><UsersRound size={20}/><span>Sales</span></button><button className={area==='operations'||area==='grow'?'active':''} onClick={onMenu} aria-label="Open all business areas"><BriefcaseBusiness size={20}/><span>More</span></button></>}</nav>;
}
