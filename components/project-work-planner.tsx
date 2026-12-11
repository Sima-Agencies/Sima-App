'use client';
import {useState,type FormEvent} from 'react';
import {Clock3,GitBranchPlus,Plus} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {addSubtask,logTaskTime,projectTimeSummary,setTaskDependencies,taskBlockers} from '../lib/task-planning';
import {VoiceTaskCapture} from './voice-task-capture';

export function ProjectWorkPlanner({data,workspace,save,readOnly=false}:{data:Workspace;workspace:string;save:(next:Workspace)=>Promise<boolean>;readOnly?:boolean}){
  const [projectId,setProjectId]=useState(data.jobs[0]?.id||'');
  const [taskId,setTaskId]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const project=data.jobs.find(item=>item.id===projectId)||data.jobs[0];
  const selected=project?.tasks.find(item=>item.id===taskId)||project?.tasks[0];
  const summary=project?projectTimeSummary(data,project.id):null;
  async function run(make:()=>Workspace,form?:HTMLFormElement){
    setBusy(true);setMessage('');
    try{if(await save(make())){setMessage('Project work saved.');form?.reset();}else setMessage('The change could not be saved.');}
    catch(error){setMessage(error instanceof Error?error.message:'Check the task details.');}
    finally{setBusy(false);}
  }
  if(!project)return <section className="panel form-panel" aria-label="Project work planner"><div className="section-heading"><div><span className="eyebrow">PROJECT WORK PLANNER</span><h2>Start with your next tasks.</h2><p>Approved voice tasks can create a general work area automatically.</p></div></div><VoiceTaskCapture data={data} workspace={workspace} projectId="" save={save} readOnly={readOnly}/></section>;
  return <section className="panel form-panel" aria-label="Project work planner">
    <div className="section-heading"><div><span className="eyebrow">PROJECT WORK PLANNER</span><h2>Break down the work. Track the time.</h2><p>Subtasks, blockers and hours stay attached to their project tasks.</p></div><GitBranchPlus size={28} color="#70558e"/></div>
    <VoiceTaskCapture data={data} workspace={workspace} projectId={project.id} save={save} readOnly={readOnly}/>
    <div className="form-grid"><label className="field"><span>Project</span><select value={project.id} onChange={event=>{setProjectId(event.target.value);setTaskId('')}}>{data.jobs.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label className="field"><span>Task</span><select value={selected?.id||''} onChange={event=>setTaskId(event.target.value)}>{project.tasks.map(item=><option key={item.id} value={item.id}>{item.parentTaskId?'↳ ':''}{item.title}</option>)}</select></label></div>
    <div className="stats"><div><span><Clock3 size={17}/>Time recorded</span><h3>{summary?.total||0} hours</h3><small>{summary?.entries||0} entries</small></div><div><span>Billable time</span><h3>{summary?.billable||0} hours</h3><small>Recorded only; no invoice created automatically.</small></div><div><span>Tasks</span><h3>{project.tasks.filter(item=>item.done).length}/{project.tasks.length}</h3><small>Completed in this project</small></div></div>
    {selected&&<>
      <div className="note-card"><h3>{selected.title}</h3>{selected.parentTaskId&&<p>Subtask of {project.tasks.find(item=>item.id===selected.parentTaskId)?.title||'another task'}</p>}{taskBlockers(data,project.id,selected.id).length?<p><b>Waiting on:</b> {taskBlockers(data,project.id,selected.id).join(', ')}</p>:<p>No outstanding blockers.</p>}{(selected.timeEntries||[]).slice().reverse().map(entry=><div className="activity-row" key={entry.id}><span><b>{entry.hours}h · {entry.billable?'Billable':'Non-billable'}</b><small>{entry.date} · {data.members.find(member=>member.id===entry.memberId)?.name||'Business owner'}</small><small>{entry.note}</small></span></div>)}</div>
      <div className="dashboard-grid"><form className="note-card" onSubmit={(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget;run(()=>addSubtask(data,project.id,selected.id,String(new FormData(form).get('title')||'')),form)}}><h3>Add a subtask</h3><label className="field"><span>Next step</span><input name="title" required maxLength={240} placeholder="What needs to happen?"/></label><button className="btn" disabled={readOnly||busy||project.tasks.length>=50}><Plus size={15}/>Add subtask</button></form>
      <form className="note-card" onSubmit={(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget;const ids=Array.from(new FormData(form).getAll('dependencies')).map(String);run(()=>setTaskDependencies(data,project.id,selected.id,ids))}}><h3>Task dependencies</h3><p className="muted">Select the work that should finish first.</p><div style={{maxHeight:140,overflowY:'auto'}}>{project.tasks.filter(item=>item.id!==selected.id).map(item=><label className="check-label" key={item.id}><input type="checkbox" name="dependencies" value={item.id} key={selected.id+item.id} defaultChecked={(selected.dependsOnTaskIds||[]).includes(item.id)} disabled={readOnly||busy}/>{item.title}</label>)}</div><button className="btn" disabled={readOnly||busy}>Save dependencies</button></form></div>
      <form className="note-card" onSubmit={(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();const form=event.currentTarget;const fields=new FormData(form);run(()=>logTaskTime(data,project.id,selected.id,{date:String(fields.get('date')),memberId:String(fields.get('memberId')||''),hours:Number(fields.get('hours')),note:String(fields.get('note')||''),billable:fields.get('billable')==='on'}),form)}}><h3>Log time against this task</h3><div className="form-grid"><label className="field"><span>Date</span><input name="date" type="date" defaultValue={new Date().toLocaleDateString('en-CA')} required/></label><label className="field"><span>Hours</span><input name="hours" type="number" min="0.25" max="24" step="0.25" required/></label><label className="field"><span>Person</span><select name="memberId"><option value="">Business owner</option>{data.members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label className="field"><span>Work note</span><input name="note" maxLength={500} placeholder="What was done?"/></label></div><label className="check-label"><input name="billable" type="checkbox"/>Billable time</label><button className="btn primary" disabled={readOnly||busy}>Record hours</button></form>
    </>}
    {!selected&&<p>Add a task to this project to plan its steps and record time.</p>}{message&&<p role="status">{message}</p>}
  </section>;
}
