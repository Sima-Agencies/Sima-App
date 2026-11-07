'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
export function OverviewTaskChecks({data,onChange}:{data:Workspace,onChange?:(project:string,task:string,done:boolean)=>Promise<boolean>}){
 const [busy,setBusy]=useState(''),[error,setError]=useState('');const tasks=data.jobs.flatMap(j=>j.tasks.filter(t=>!t.done).map(t=>({...t,projectId:j.id,project:j.title}))).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).slice(0,4);
 return <section className="panel form-panel today-checks"><span className="eyebrow">ONE STEP AT A TIME</span><h2>Make room for progress.</h2><p>Your next four unfinished tasks, ordered by due date.</p>{tasks.map(t=><label className="task-check-row" key={t.id}><input type="checkbox" aria-label={'Complete '+t.title} disabled={!onChange||!!busy} checked={false} onChange={async()=>{setBusy(t.id);try{if(!await onChange?.(t.projectId,t.id,true))setError('Task was not saved. Please retry.')}catch{setError('Task was not saved. Please retry.')}finally{setBusy('')}}}/><span><b>{t.title}</b><small>{t.project} · {t.due||'No due date'}</small></span><span className={'priority-pill '+t.priority}>{t.priority}</span></label>)}{!tasks.length&&<p>All clear. Add your next task in My Business.</p>}{!onChange&&<small>Sign in to complete tasks in your own workspace.</small>}{error&&<p role="alert">{error}</p>}</section>
}
