'use client';
import {createContext,useContext,useEffect,useRef,useState,useCallback,type ReactNode} from 'react';
import {MoreHorizontal,Pin,PinOff,EyeOff,Eye,Settings2,X,ArrowUpRight,Pencil,RotateCcw,ArrowLeft,ArrowRight} from 'lucide-react';
import {readLayoutPreferences,updateBlockPreference,type LayoutPreferences,type BlockPreference} from '../lib/layout-preferences';

type Block={id:string;title:string;view:BlockPreference['view'];tab?:string;onEdit?:()=>void};
type LayoutContextType={preferences:LayoutPreferences;register:(block:Block)=>void;show:(block:Block)=>void;openManager:()=>void;restore:(block:Block)=>void;setOnHome:(block:Block,enabled:boolean)=>void};
const LayoutContext=createContext<LayoutContextType|null>(null);

let bodyLocks=0,bodyOverflow='';
function lockBody(){if(bodyLocks++===0){bodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden'}return()=>{if(--bodyLocks===0)document.body.style.overflow=bodyOverflow}}

function LayoutDialog({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{const unlock=lockBody();const previous=document.activeElement as HTMLElement|null;ref.current?.querySelector<HTMLElement>('button,input')?.focus();return()=>{unlock();if(previous?.isConnected)previous.focus();else document.querySelector<HTMLButtonElement>('[aria-label="Customize workspace layout"]')?.focus()}},[]);
 return <div className="layout-dialog-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose()}}><section ref={ref} className="layout-dialog" role="dialog" aria-modal="true" aria-label={title} onKeyDown={e=>{
  if(e.key==='Escape'){e.stopPropagation();onClose()}
  if(e.key==='Tab'){const items=ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,a[href]');if(!items?.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
 }}><header><h2>{title}</h2><button className="icon-button" aria-label="Close block controls" onClick={onClose}><X size={20}/></button></header>{children}</section></div>;
}

export function WorkspaceLayoutProvider({storageKey,onOpen,children}:{storageKey:string;onOpen:(view:string,tab?:string)=>void;children:ReactNode}){
 const [preferences,setPreferences]=useState<LayoutPreferences>({}),[selected,setSelected]=useState<Block|null>(null),[manager,setManager]=useState(false),[rename,setRename]=useState(false),[label,setLabel]=useState(''),[message,setMessage]=useState('');
 const [registry,setRegistry]=useState(()=>new Map<string,Block>());
 useEffect(()=>{let current=true;queueMicrotask(()=>{if(current){try{setPreferences(readLayoutPreferences(localStorage.getItem(storageKey)))}catch{setPreferences({})}}});return()=>{current=false}},[storageKey]);
 const register=useCallback((block:Block)=>setRegistry(previous=>{const prior=previous.get(block.id);if(prior?.title===block.title&&prior.view===block.view&&prior.tab===block.tab&&prior.onEdit===block.onEdit)return previous;const next=new Map(previous);next.set(block.id,block);return next}),[]);
 const show=useCallback((block:Block)=>{setSelected(block);setRename(false);setLabel('');setMessage('')},[]);
 function change(block:Block,patch:Partial<BlockPreference>){
  if(patch.pinned&&!preferences[block.id]?.pinned&&Object.values(preferences).filter(p=>p.pinned).length>=4){setMessage('You can pin up to four shortcuts. Unpin one to make space.');return;}
  if(patch.sidebar&&!preferences[block.id]?.sidebar&&Object.values(preferences).filter(p=>p.sidebar).length>=6){setMessage('You can add up to six sidebar shortcuts. Remove one to make space.');return;}
  const next=updateBlockPreference(preferences,block.id,block,patch);setPreferences(next);try{localStorage.setItem(storageKey,JSON.stringify(next));setMessage('Saved on this device.')}catch{setMessage('Changed for this session. This browser could not save the preference.')}
 }
 const known=Array.from(new Set([...registry.keys(),...Object.keys(preferences)]));
 const prefs=selected?preferences[selected.id]:undefined;
 const blockTitle=(block:Block)=>preferences[block.id]?.label||block.title;
 return <LayoutContext.Provider value={{preferences,register,show,openManager:()=>{setManager(true);setMessage('')},restore:block=>change(block,{hidden:false}),setOnHome:(block,onHome)=>change(block,{onHome})}}>{children}
  {selected&&<LayoutDialog title={rename?'Rename block':blockTitle(selected)} onClose={()=>setSelected(null)}>{rename?<form onSubmit={e=>{e.preventDefault();change(selected,{label:label.trim()||undefined});setRename(false)}}><label>Block name<input autoFocus aria-label="Block name" value={label} maxLength={80} onChange={e=>setLabel(e.target.value)}/></label><p className="muted">This changes the label on this device. Business records stay as saved.</p><button className="btn primary" type="submit">Save name</button></form>:<div className="layout-menu-actions"><button onClick={()=>{onOpen(selected.view,selected.tab);setSelected(null)}}><ArrowUpRight size={18}/>Open feature</button>{selected.onEdit&&<button onClick={()=>{selected.onEdit?.();setSelected(null)}}><Pencil size={18}/>Edit details</button>}<button onClick={()=>change(selected,{pinned:!prefs?.pinned})}>{prefs?.pinned?<PinOff size={18}/>:<Pin size={18}/>} {prefs?.pinned?'Unpin from top bar':'Pin to top bar'}</button><button onClick={()=>change(selected,{sidebar:!prefs?.sidebar})}><Pin size={18}/>{prefs?.sidebar?'Remove from sidebar':'Add to sidebar'}</button><button onClick={()=>{setLabel(blockTitle(selected));setRename(true)}}><Pencil size={18}/>Rename block</button><button onClick={()=>{change(selected,{hidden:!prefs?.hidden});setSelected(null)}}>{prefs?.hidden?<Eye size={18}/>:<EyeOff size={18}/>} {prefs?.hidden?'Show block':'Hide block'}</button></div>}<p className="layout-message" role="status">{message}</p><small>Hold a block, right-click it, or use its three-dot button. Restore hidden blocks from Layout.</small></LayoutDialog>}
  {manager&&<LayoutDialog title="Your workspace layout" onClose={()=>setManager(false)}><p>Hide or restore blocks and manage your top-bar shortcuts. Saved on this device for this workspace.</p><div className="layout-block-list">{known.map(id=>{const saved=preferences[id],block=registry.get(id)||(saved?{id,...saved}:null);if(!block)return null;return <div key={id}><span><b>{blockTitle(block)}</b><small>{saved?.hidden?'Hidden':saved?.pinned?'Pinned shortcut':'Visible'}</small></span><button className="icon-button" aria-label={(saved?.pinned?'Unpin ':'Pin ')+blockTitle(block)} onClick={()=>change(block,{pinned:!saved?.pinned})}>{saved?.pinned?<PinOff size={18}/>:<Pin size={18}/>}</button><button className="icon-button" aria-label={(saved?.sidebar?'Remove from sidebar ':'Add to sidebar ')+blockTitle(block)} onClick={()=>change(block,{sidebar:!saved?.sidebar})}><Pin size={18}/></button><button className="icon-button" aria-label={(saved?.hidden?'Restore ':'Hide ')+blockTitle(block)} onClick={()=>change(block,{hidden:!saved?.hidden})}>{saved?.hidden?<Eye size={18}/>:<EyeOff size={18}/>}</button></div>})}</div><p className="layout-message" role="status">{message}</p><button className="btn" onClick={()=>{setPreferences({});try{localStorage.removeItem(storageKey);setMessage('Default layout restored.')}catch{setMessage('Defaults restored for this session.')}}}><RotateCcw size={16}/>Restore default layout</button></LayoutDialog>}

 </LayoutContext.Provider>;
}

export function useHomeBlocks() {
 const context=useContext(LayoutContext);
 return {
  shown:(id:string)=>!!context?.preferences[id]?.onHome,
  setShown:(id:string,title:string,enabled:boolean)=>context?.setOnHome({id,title,view:'home'},enabled),
 };
}
export function LayoutControl(){const context=useContext(LayoutContext);return <button className="btn small layout-control" aria-label="Customize workspace layout" onClick={()=>context?.openManager()}><Settings2 size={17}/><span className="toolbar-label">Layout</span></button>}
export function PinnedFeatures({onOpen}:{onOpen:(view:string,tab?:string)=>void}){
 const ctx=useContext(LayoutContext);const pins=Object.entries(ctx?.preferences||{}).filter(([,p])=>p.pinned);if(!pins.length)return null;
 return <nav className="pinned-features" aria-label="Pinned features"><Pin size={14} aria-hidden="true"/>{pins.map(([id,p])=><button key={id} onClick={()=>onOpen(p.view,p.tab)}>{p.label||p.title}<ArrowUpRight size={13}/></button>)}</nav>;
}
export function SidebarPinnedFeatures({onOpen}:{onOpen:(view:string,tab?:string)=>void}){
 const ctx=useContext(LayoutContext);const pins=Object.entries(ctx?.preferences||{}).filter(([,preference])=>preference.sidebar);if(!pins.length)return null;
 return <div className="sidebar-pinned-features" aria-label="Your sidebar shortcuts"><span className="eyebrow">YOUR SHORTCUTS</span>{pins.map(([id,preference])=><button key={id} onClick={()=>onOpen(preference.view,preference.tab)}><Pin size={15}/><span>{preference.label||preference.title}</span></button>)}</div>;
}

export function CustomizableBlock({id,title,view,tab,onEdit,className='',retainWhenHidden=false,children}:{id:string;title:string;view:BlockPreference['view'];tab?:string;onEdit?:()=>void;className?:string;retainWhenHidden?:boolean;children:ReactNode|((title:string)=>ReactNode)}){
 const context=useContext(LayoutContext),timer=useRef<ReturnType<typeof setTimeout>|null>(null),origin=useRef({x:0,y:0}),held=useRef(false),block={id,title,view,tab,onEdit};
 useEffect(()=>{context?.register(block)},[context?.register,id,title,view,tab,onEdit]);
 const cancel=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null};useEffect(()=>cancel,[]);
 const label=context?.preferences[id]?.label||title;
 const hidden=!!context?.preferences[id]?.hidden;
 if(hidden&&!retainWhenHidden)return null;
 if(!context)return <div className={className}>{typeof children==='function'?children(title):children}</div>;
 return <div className={'customizable-block '+className} data-block-id={id} tabIndex={0} aria-label={label+' block'} aria-keyshortcuts="Shift+F10" onContextMenu={e=>{if((e.target as HTMLElement).closest('[data-block-id]')!==e.currentTarget)return;if((e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]'))return;e.preventDefault();context.show(block)}} onKeyDown={e=>{if((e.target as HTMLElement).closest('[data-block-id]')!==e.currentTarget)return;if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();context.show(block)}}} onPointerDownCapture={e=>{cancel();held.current=false;if((e.target as HTMLElement).closest('[data-block-id]')!==e.currentTarget)return;if(!e.isPrimary||e.button!==0||(e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true],[data-no-customize]'))return;origin.current={x:e.clientX,y:e.clientY};timer.current=setTimeout(()=>{held.current=true;context.show(block)},600)}} onPointerMoveCapture={e=>{if(Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>12)cancel()}} onPointerUpCapture={cancel} onPointerCancelCapture={cancel} onClickCapture={e=>{if(held.current){e.preventDefault();e.stopPropagation();held.current=false}}}>
  {retainWhenHidden?<>{hidden&&<div className="hidden-feature-notice"><span>{label} is hidden on this device.</span><button className="btn small" onClick={()=>context.restore(block)}>Restore feature</button></div>}<div className="workspace-feature-content" hidden={hidden}>{typeof children==='function'?children(label):<>{label!==title&&<p className="custom-block-name">{label}</p>}{children}</>}</div></>:typeof children==='function'?children(label):children}<button type="button" className="block-options" data-no-customize aria-label={'Options for '+label} onClick={()=>context.show(block)}><MoreHorizontal size={18}/></button>
 </div>;
}

export function SidebarDismissLayer({open,onClose}:{open:boolean;onClose:()=>void}){
 useEffect(()=>{if(!open)return;const unlock=window.matchMedia('(max-width:1000px)').matches?lockBody():()=>{};const previous=document.activeElement as HTMLElement|null;const sidebar=document.querySelector<HTMLElement>('.sidebar.open');sidebar?.querySelector<HTMLElement>('a,button')?.focus();const listener=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key==='Tab'){const items=sidebar?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),select');if(!items?.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}};document.addEventListener('keydown',listener);return()=>{unlock();document.removeEventListener('keydown',listener);if(previous?.isConnected)previous.focus()}},[open]);
 return open?<button className="sidebar-dismiss-layer" aria-label="Close navigation menu" onClick={onClose}/>:null;
}

export function WorkspaceSteps({steps,panels,label='Choose a step'}:{steps:string[];panels:ReactNode[];label?:string}){
 const [current,setCurrent]=useState(0);return <div className="workspace-steps"><div className="workspace-step-controls"><button type="button" className="icon-button" aria-label="Previous step" disabled={current===0} onClick={()=>setCurrent(current-1)}><ArrowLeft size={18}/></button><label><span>{current+1} / {steps.length}</span><select aria-label={label} value={current} onChange={e=>setCurrent(Number(e.target.value))}>{steps.map((step,i)=><option key={step} value={i}>{step}</option>)}</select></label><button type="button" className="btn small" disabled={current===steps.length-1} onClick={()=>setCurrent(current+1)}>Next<ArrowRight size={16}/></button></div>{panels.map((child,index)=><div key={steps[index]||index} hidden={index!==current}>{child}</div>)}</div>;
}
