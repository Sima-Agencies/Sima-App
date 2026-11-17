'use client';
import type {LucideIcon} from 'lucide-react';
type Metric={label:string;value:string|number;description:string;icon:LucideIcon;tone?:'lilac'|'peach'|'blue'|'sage';onClick?:()=>void};
export function WorkspaceMetrics({items,label='Workspace summary'}:{items:Metric[];label?:string}){
 return <div className="workspace-metrics" aria-label={label}>{items.map(item=>{const Icon=item.icon;const content=<><span className="workspace-metric-heading"><span className="workspace-metric-icon"><Icon size={19} strokeWidth={1.8}/></span><span>{item.label}</span></span><strong>{item.value}</strong><small>{item.description}</small></>;return item.onClick?<button type="button" key={item.label} className={'workspace-metric tone-'+(item.tone||'lilac')} onClick={item.onClick}>{content}</button>:<section key={item.label} className={'workspace-metric tone-'+(item.tone||'lilac')}>{content}</section>;})}</div>;
}
