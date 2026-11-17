'use client';
import {CustomizableBlock} from './workspace-layout';
import type {LucideIcon} from 'lucide-react';
type Metric={label:string;value:string|number;description:string;icon:LucideIcon;tone?:'lilac'|'peach'|'blue'|'sage';onClick?:()=>void};
export function WorkspaceMetrics({items,label='Workspace summary'}:{items:Metric[];label?:string}){
 return <div className="workspace-metrics" aria-label={label}>{items.map(item=>{const Icon=item.icon;const content=(title:string)=><><span className="workspace-metric-heading"><span className="workspace-metric-icon"><Icon size={19} strokeWidth={1.8}/></span><span>{title}</span></span><strong>{item.value}</strong><small>{item.description}</small></>;return <CustomizableBlock key={item.label} id={'metric.'+(label+'.'+item.label).toLowerCase().replace(/[^a-z0-9]+/g,'.')} title={item.label} view={label.toLowerCase().includes('sales')?'crm':label.toLowerCase().includes('financial')?'finance':'performance'} className="metric-block">{title=>item.onClick?<button type="button" className={'workspace-metric tone-'+(item.tone||'lilac')} onClick={item.onClick}>{content(title)}</button>:<section className={'workspace-metric tone-'+(item.tone||'lilac')}>{content(title)}</section>}</CustomizableBlock>;})}</div>;
}
