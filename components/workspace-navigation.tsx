'use client';
import {useMobileNavVisibility} from './mobile-nav-visibility';
import {CustomizableBlock,SidebarPinnedFeatures} from './workspace-layout';
import {useState} from 'react';
import {Home,BriefcaseBusiness,Palette,Compass,Building2,ChevronDown,Plus,Handshake,ReceiptText,UsersRound} from 'lucide-react';
import {coreNavigation,mobileNavigation,coreAreaFor,type WorkspaceView,type CoreArea} from '../lib/workspace-navigation';
const icons:Record<CoreArea,typeof Home>={home:Home,create:Palette,finance:ReceiptText,sales:UsersRound,operations:BriefcaseBusiness,grow:Compass,profile:Building2};
export function WorkspaceNavigation({view,tab='',restricted,onOpen,onCreate}:{view:WorkspaceView,tab?:string,restricted:boolean,onOpen:(v:string,tab?:string)=>void,onCreate:()=>void}){
 const deskActive=['desk','connect'].includes(view)||(view==='projects'&&tab==='Sima projects');
 const area=deskActive?null:coreAreaFor(view,tab);
 const [selection,setSelection]=useState<{area:CoreArea|null;expanded:CoreArea|null}|null>(null);
 const expanded=selection?.area===area?selection.expanded:area;
 const setExpanded=(next:CoreArea|null)=>setSelection({area,expanded:next});
 return <nav className="workspace-navigation" aria-label="Business areas">
  {!restricted&&<button className={'nav-standalone '+(view==='home'?'selected':'')} onClick={()=>onOpen('home')}><Home size={20}/><span>Home</span></button>}
  {!restricted&&coreNavigation.filter(group=>group.id!=='home'&&group.id!=='profile').map(group=>{const Icon=icons[group.id],active=area===group.id&&!deskActive;return <CustomizableBlock id={'nav.'+group.id} title={group.label} view={group.view} key={group.id} className="nav-custom-block"><div className={'nav-area '+(active?'current':'')} key={group.id}><div className="nav-area-heading"><button aria-current={view===group.view?'page':undefined} className={active?'selected':''} onClick={()=>{setExpanded(group.id);onOpen(group.view)}} title={group.description}><Icon size={20}/><span>{group.label}</span></button><button className="nav-expander" aria-label={(expanded===group.id?'Collapse ':'Expand ')+group.label} aria-expanded={expanded===group.id} onClick={()=>setExpanded(expanded===group.id?null:group.id)}><ChevronDown size={15}/></button></div>{expanded===group.id&&<div className="nav-area-children">{group.items.map(item=><button key={item.label} className={view===item.view&&(!('tab' in item)||tab===item.tab)?'active':''} onClick={()=>onOpen(item.view,'tab' in item?item.tab:undefined)}>{item.label}</button>)}</div>}</div></CustomizableBlock>})}
  {!restricted&&<SidebarPinnedFeatures onOpen={onOpen}/>}
  <div className="nav-global-actions">{!restricted&&<button className="nav-create" onClick={onCreate}><Plus size={19}/><span>Quick add</span><small>+</small></button>}<button className={deskActive?'selected':''} onClick={()=>onOpen('desk')}><Handshake size={19}/><span>Help Desk</span></button></div>
 </nav>;
}
export function MobileWorkspaceNavigation({view,tab='',restricted,onOpen,onCreate}:{view:WorkspaceView;tab?:string;restricted:boolean;onOpen:(v:string,tab?:string)=>void;onCreate:()=>void}){
 const hidden=useMobileNavVisibility(view,tab);
 if(restricted)return null;
 const active=coreAreaFor(view,tab);
 return <nav className={'mobile-workspace-nav mobile-favourites'+(hidden?' is-scrolling-down':'')} aria-label="Mobile business navigation">
  {mobileNavigation.map(item=>{
   const Icon=item.id==='create'?Plus:icons[item.id];
   const selected=item.id===active;
   return <button type="button" key={item.id} aria-current={selected?'page':undefined}
    className={(selected?'active ':'')+(item.id==='create'?'favourite-create':'')}
    onClick={()=>item.id==='create'?onCreate():onOpen(item.view,item.id==='home'?undefined:'Overview')}>
    <span className="mobile-nav-icon"><Icon size={20} aria-hidden="true"/></span><span>{item.label}</span>
   </button>;
  })}
 </nav>;
}
