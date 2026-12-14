import {isWorkspaceView, type WorkspaceView} from './workspace-navigation.ts';

export type BlockPreference={title:string;view:WorkspaceView;tab?:string;label?:string;hidden?:boolean;pinned?:boolean;sidebar?:boolean;onHome?:boolean};
export type LayoutPreferences=Record<string,BlockPreference>;
export function readLayoutPreferences(value:string|null):LayoutPreferences{
 try{const parsed=JSON.parse(value||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return{};const result:LayoutPreferences={};let pins=0;
 for(const [id,item] of Object.entries(parsed).slice(0,80)){
  if(['__proto__','constructor','prototype'].includes(id)||!/^[a-zA-Z0-9._-]{1,100}$/.test(id)||!item||typeof item!=='object')continue;
  const p=item as Record<string,unknown>;if(typeof p.title!=='string'||!isWorkspaceView(p.view))continue;
  result[id]={title:p.title.slice(0,100),view:p.view,tab:typeof p.tab==='string'?p.tab.slice(0,100):undefined,label:typeof p.label==='string'?p.label.slice(0,80):undefined,hidden:p.hidden===true,pinned:p.pinned===true&&pins++<4,sidebar:p.sidebar===true,onHome:p.onHome===true};
 }return result;
 }catch{return{}}
}
export function updateBlockPreference(preferences:LayoutPreferences,id:string,block:BlockPreference,change:Partial<BlockPreference>):LayoutPreferences{
 return {...preferences,[id]:{...block,...preferences[id],...change}};
}
