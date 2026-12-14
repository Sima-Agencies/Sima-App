'use client';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {addTimelineDays,datePixel,dependencyCycle,zoomDays,type TimelineZoom} from '../lib/job-timeline';
import {formatDate} from '../lib/format';
import type {Workspace} from '../lib/workspace';

type Job=Workspace['jobs'][number];
type Change={start:string;due:string;startsAfter?:string};
const day=(value:string)=>value.slice(0,10);
const plotWidth=840,nameWidth=220,rowHeight=45,header=36;
const zooms=['Week','Month','Quarter'] as const;

export function WorkGantt({data,save,readOnly,onJob,onCreate}:{data:Workspace;save:(value:Workspace)=>Promise<boolean>;readOnly:boolean;onJob:(id:string)=>void;onCreate:()=>void}){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const [from,setFrom]=useState(today),[zoom,setZoom]=useState<TimelineZoom>('Month');
 const [showTable,setShowTable]=useState(false),[selected,setSelected]=useState<Job|null>(null);
 const [form,setForm]=useState<Change>({start:'',due:''}),[message,setMessage]=useState('');
 const [mobileChart,setMobileChart]=useState(false),[saving,setSaving]=useState(false);
 const drag=useRef<{job:Job;clientX:number;mode:'move'|'start'|'due'}|null>(null);
 const detail=useRef<HTMLDialogElement>(null),full=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(selected&&!detail.current?.open)detail.current?.showModal()},[selected]);
 useEffect(()=>{if(mobileChart&&!full.current?.open)full.current?.showModal()},[mobileChart]);
 const dated=data.jobs.filter(job=>/^\d{4}-\d{2}-\d{2}$/.test(day(job.due))).sort((a,b)=>{
  const late=(job:Job)=>job.status!=='completed'&&day(job.due)<today;
  return Number(late(b))-Number(late(a))||a.due.localeCompare(b.due);
 });
 const end=addTimelineDays(from,zoomDays[zoom]-1);
 const visible=dated.filter(job=>day(job.due)>=from&&jobStart(job)<=end);
 const timeline=dated.slice().sort((a,b)=>a.due.localeCompare(b.due)).filter(job=>job.due>=today||job.status!=='completed');
 const grouped=new Map<string,Job[]>();
 for(const job of timeline){
  const date=day(job.due);
  grouped.set(date,[...(grouped.get(date)||[]),job]);
 }
 function select(job:Job){
  setMessage('');
  setForm({start:jobStart(job),due:day(job.due),startsAfter:job.startsAfter});
  setSelected(job);
 }
 function jobStart(job:Job){
  const value=day(job.start||job.createdAt);
  return /^\d{4}-\d{2}-\d{2}$/.test(value)&&value<=day(job.due)?value:day(job.due);
 }
 async function saveDates(job:Job,next:Change){
  if(readOnly||saving)return;
  if(!next.start||!next.due||next.due<next.start){setMessage('Choose an end date on or after the start date.');return;}
  const jobs=data.jobs.map(item=>item.id===job.id?{...item,...next}:item);
  if(dependencyCycle(jobs)){setMessage('These jobs would depend on each other. Choose a different predecessor.');return;}
  setSaving(true);
  try{
   if(await save({...data,jobs})){
    setMessage('Job dates saved.');
    if(selected?.id===job.id)setSelected(jobs.find(item=>item.id===job.id)||null);
   }else setMessage('Could not save job dates. Try again.');
  }finally{setSaving(false)}
 }
 function startDrag(event:ReactPointerEvent<SVGElement>,job:Job,mode:'move'|'start'|'due'){
  if(readOnly||event.pointerType!=='mouse'||event.button!==0)return;
  event.currentTarget.setPointerCapture(event.pointerId);
  drag.current={job,clientX:event.clientX,mode};
 }
 function stopDrag(event:ReactPointerEvent<SVGElement>){
  const active=drag.current;
  drag.current=null;
  if(!active)return;
  const delta=Math.round((event.clientX-active.clientX)*zoomDays[zoom]/plotWidth);
  if(!delta){select(active.job);return;}
  const {job,mode}=active;
  const start=jobStart(job),due=day(job.due);
  void saveDates(job,{
   start:mode==='due'?start:addTimelineDays(start,delta),
   due:mode==='start'?due:addTimelineDays(due,delta),
   startsAfter:job.startsAfter,
  });
 }
 return <section className="panel form-panel work-gantt">
  <header className="section-heading"><div><h1>Job timeline</h1><p>Plan job dates and see what is due next.</p></div>{!readOnly&&<button className="btn lime" onClick={onCreate}>New job</button>}</header>
  {message&&!selected&&<p role="status">{message}</p>}
  {!data.jobs.length?<p>No jobs yet. Create your first job.</p>:!dated.length?<p>Add due dates to your job cards to see them here.</p>:<>
   <div className="button-row work-gantt-controls">
    <label className="field"><span>Start date</span><input type="date" value={from} onChange={event=>{if(event.target.value)setFrom(event.target.value)}}/></label>
    <label className="field"><span>Zoom</span><select value={zoom} onChange={event=>setZoom(event.target.value as TimelineZoom)}>{zooms.map(item=><option key={item}>{item}</option>)}</select></label>
    <button className="btn" onClick={()=>setFrom(addTimelineDays(from,-zoomDays[zoom]))}>Previous</button><button className="btn" onClick={()=>setFrom(addTimelineDays(from,zoomDays[zoom]))}>Next</button>
    <button className="btn" onClick={()=>setFrom(today)}>Today</button>
   </div>
   <div className="work-gantt-desktop">{visible.length?<TimelineChart id="job-dependency" from={from} end={end} today={today} zoom={zoom} visible={visible} readOnly={readOnly} jobStart={jobStart} onPick={select} onStart={startDrag} onEnd={stopDrag} onCancel={()=>{drag.current=null}}/>:<p>No jobs in this range.</p>}</div>
   <div className="work-gantt-phone">
    <button className="btn" onClick={()=>setMobileChart(true)}>Full Gantt</button>
    {Array.from(grouped).map(([date,items])=><section key={date}><h2>{formatDate(date)}</h2>{items.map(job=><button type="button" className="activity-row" key={job.id} onClick={()=>select(job)}>{job.title}</button>)}</section>)}
   </div>
   <button type="button" className="btn" aria-expanded={showTable} onClick={()=>setShowTable(value=>!value)}>{showTable?'Hide data':'Show data'}</button>
   {showTable&&<div className="table-scroll"><table><caption>Jobs in the selected range</caption><thead><tr><th>Job</th><th>Start</th><th>Due</th><th>Complete</th></tr></thead><tbody>{visible.map(job=><tr key={job.id}><td><button className="text-btn" onClick={()=>select(job)}>{job.title}</button></td><td>{formatDate(jobStart(job))}</td><td>{formatDate(job.due)}</td><td>{job.tasks.filter(task=>task.done).length} of {job.tasks.length} tasks</td></tr>)}</tbody></table></div>}
  </>}
  <dialog className="work-gantt-full" ref={full} onClose={()=>setMobileChart(false)} aria-label="Full job Gantt">
   <header className="section-heading"><h2>Job Gantt</h2><button className="btn" onClick={()=>full.current?.close()}>Close</button></header>
   {mobileChart&&<TimelineChart id="job-dependency-full" from={from} end={end} today={today} zoom={zoom} visible={visible} readOnly={readOnly} jobStart={jobStart} onPick={select} onStart={startDrag} onEnd={stopDrag} onCancel={()=>{drag.current=null}}/>}
  </dialog>
  <dialog className="work-gantt-detail" ref={detail} onClose={()=>setSelected(null)} aria-label="Job details">
   {selected&&<><header className="section-heading"><h2>{selected.title}</h2><button className="btn" onClick={()=>detail.current?.close()}>Close</button></header>
    <p>{data.contacts.find(contact=>contact.id===selected.customerId)?.company||'Internal job'}</p>
    <p>Next action · {selected.tasks.find(task=>!task.done)?.title||'Review job progress'}</p>
    <ul>{selected.tasks.map(task=><li key={task.id}>{task.title} · {task.done?'Done':formatDate(task.due)}</li>)}</ul>
    {!readOnly&&<details><summary>Edit dates</summary><form onSubmit={event=>{event.preventDefault();void saveDates(selected,form)}}>
     <label className="field"><span>Start</span><input type="date" required value={form.start} onChange={event=>setForm({...form,start:event.target.value})}/></label>
     <label className="field"><span>Due</span><input type="date" required value={form.due} onChange={event=>setForm({...form,due:event.target.value})}/></label>
     <label className="field"><span>Starts after</span><select value={form.startsAfter||''} onChange={event=>setForm({...form,startsAfter:event.target.value||undefined})}><option value="">No dependency</option>{data.jobs.filter(job=>job.id!==selected.id).map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
     <button type="submit" className="btn primary" disabled={saving}>Save dates</button>
    </form></details>}
    {message&&<p role="status">{message}</p>}
    <button className="btn" onClick={()=>{detail.current?.close();onJob(selected.id)}}>Open job card</button>
   </>}
  </dialog>
 </section>;
}


function TimelineChart({id,from,end,today,zoom,visible,readOnly,jobStart,onPick,onStart,onEnd,onCancel}: {
 id:string;from:string;end:string;today:string;zoom:TimelineZoom;visible:Job[];readOnly:boolean;jobStart:(job:Job)=>string;
 onPick:(job:Job)=>void;onStart:(event:ReactPointerEvent<SVGElement>,job:Job,mode:"move"|"start"|"due")=>void;
 onEnd:(event:ReactPointerEvent<SVGElement>)=>void;onCancel:()=>void;
}){
  const x=(date:string)=>nameWidth+Math.max(0,Math.min(plotWidth,datePixel(from,date,zoom,plotWidth)));
  const height=Math.max(115,header+visible.length*rowHeight+8);
  const points=zoom==='Week'?1:zoom==='Month'?7:14;
  return <div className="work-gantt-scroll" tabIndex={0} aria-label="Horizontally scrollable job Gantt">
   <svg width={nameWidth+plotWidth} height={height} aria-label={`Job Gantt, ${formatDate(from)} to ${formatDate(end)}, ${visible.length} jobs`}>
    <defs><marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--new-muted)"/></marker></defs>
    {Array.from({length:Math.ceil(zoomDays[zoom]/points)},(_,index)=>{
     const date=addTimelineDays(from,index*points);
     return <g key={date}><line x1={x(date)} x2={x(date)} y1={header} y2={height} stroke="var(--new-line)"/>
      <text x={x(date)+4} y="22" fill="currentColor" fontSize="11">{formatDate(date)}</text></g>;
    })}
    {today>=from&&today<=end&&<line x1={x(today)} x2={x(today)} y1={header} y2={height} stroke="var(--new-lime)" strokeWidth="3"/>}
    {visible.map((job,index)=>{
     const y=header+index*rowHeight+12,left=x(jobStart(job)),right=x(addTimelineDays(job.due,1)),width=Math.max(8,right-left);
     const percent=job.tasks.length?job.tasks.filter(task=>task.done).length/job.tasks.length:Number(job.status==='completed');
     const late=job.status!=='completed'&&day(job.due)<today;
     const predecessor=visible.findIndex(item=>item.id===job.startsAfter);
     const prior=visible[predecessor];
     const arrowStart=prior?x(addTimelineDays(prior.due,1)):0;
     const arrowY=header+predecessor*rowHeight+22;
     return <g key={job.id}>
      <title>{job.title} · {formatDate(jobStart(job))} to {formatDate(job.due)} · {Math.round(percent*100)}% complete{late?' · Late':''}</title>
      <text x="10" y={y+14} fontSize="13" fill="currentColor">{job.title.length>25?job.title.slice(0,24)+'…':job.title}{late?' · Late':''}</text>
      {prior&&<path d={`M${arrowStart},${arrowY} H${arrowStart+9} V${y+10} H${left-3}`} fill="none" stroke="var(--new-muted)" markerEnd={`url(#${id})`}/>}
      <rect className="work-gantt-bar" role="button" tabIndex={0} aria-label={'Open '+job.title}
       x={left} y={y} width={width} height="22" rx="6" fill="var(--new-primary)" opacity=".82" stroke={late?'#e47b32':undefined} strokeWidth="2"
       onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onPick(job)}}}
       onClick={event=>{if(event.detail===0||readOnly||window.matchMedia('(pointer:coarse)').matches)onPick(job)}}
       onPointerDown={event=>onStart(event,job,'move')} onPointerUp={onEnd} onPointerCancel={onCancel}/>
      <rect x={left} y={y+16} width={width*percent} height="6" rx="3" fill="var(--new-lime)" pointerEvents="none"/>
      {!readOnly&&width>28&&(['start','due'] as const).map(mode=><rect key={mode} x={mode==='start'?left:right-7} y={y+1} height="20" width="7" rx="2" className="work-gantt-handle" fill="white" opacity=".78" onPointerDown={event=>onStart(event,job,mode)} onPointerUp={onEnd} onPointerCancel={onCancel}/>)}
      {job.tasks.filter(task=>task.due&&task.due>=from&&task.due<=end).map(task=><path key={task.id} d={`M${x(task.due)},${y-9} l5,5 -5,5 -5,-5 z`} fill="var(--new-primary)"><title>{task.title}</title></path>)}
     </g>;
    })}
   </svg>
  </div>;
 }
