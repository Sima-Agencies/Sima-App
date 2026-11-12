import type {Task, Workspace} from './workspace';

function projectFor(data:Workspace, projectId:string){
  const project=data.jobs.find(job=>job.id===projectId);
  if(!project)throw Error('Choose an existing project.');
  return project;
}

export function addSubtask(data:Workspace,projectId:string,parentTaskId:string,title:string):Workspace{
  const project=projectFor(data,projectId);
  const parent=project.tasks.find(task=>task.id===parentTaskId);
  if(!parent)throw Error('Choose an existing parent task.');
  if(project.tasks.length>=50)throw Error('This project can hold up to 50 tasks.');
  const clean=title.trim();
  if(!clean||clean.length>240)throw Error('Enter a subtask title of up to 240 characters.');
  const subtask:Task={id:crypto.randomUUID(),title:clean,parentTaskId,done:false,stage:'todo',priority:parent.priority,assignee:parent.assignee,start:parent.start,due:parent.due};
  return {...data,jobs:data.jobs.map(job=>job.id===projectId?{...job,tasks:[...job.tasks,subtask],status:job.status==='completed'?'in_progress':job.status}:job)};
}

export function setTaskDependencies(data:Workspace,projectId:string,taskId:string,ids:string[]):Workspace{
  const project=projectFor(data,projectId);
  const task=project.tasks.find(item=>item.id===taskId);
  if(!task)throw Error('Choose an existing task.');
  const unique=[...new Set(ids)];
  if(unique.length>20||unique.includes(taskId)||unique.some(id=>!project.tasks.some(item=>item.id===id)))throw Error('Choose valid tasks in this project.');
  const edges=new Map(project.tasks.map(item=>[item.id,[...(item.id===taskId?unique:item.dependsOnTaskIds||[]),...project.tasks.filter(child=>child.parentTaskId===item.id).map(child=>child.id)]]));
  const visited=new Set<string>();
  const reachesTask=(id:string):boolean=>{
    if(id===taskId)return true;
    if(visited.has(id))return false;
    visited.add(id);
    return (edges.get(id)||[]).some(reachesTask);
  };
  if(unique.some(id=>{visited.clear();return reachesTask(id)}))throw Error('That dependency would create a circular task chain.');
  return {...data,jobs:data.jobs.map(job=>job.id===projectId?{...job,tasks:job.tasks.map(item=>item.id===taskId?{...item,dependsOnTaskIds:unique}:item)}:job)};
}

export function taskBlockers(data:Workspace,projectId:string,taskId:string):string[]{
  const project=projectFor(data,projectId);
  const task=project.tasks.find(item=>item.id===taskId);
  if(!task)return [];
  return [
    ...(task.dependsOnTaskIds||[]).map(id=>project.tasks.find(item=>item.id===id)).filter((item):item is Task=>!!item&&!item.done).map(item=>item.title),
    ...project.tasks.filter(item=>item.parentTaskId===taskId&&!item.done).map(item=>item.title),
  ];
}

export function logTaskTime(data:Workspace,projectId:string,taskId:string,entry:{date:string;memberId:string;hours:number;note:string;billable:boolean}):Workspace{
  const project=projectFor(data,projectId);
  const task=project.tasks.find(item=>item.id===taskId);
  if(!task)throw Error('Choose an existing task.');
  if((task.timeEntries||[]).length>=200)throw Error('This task has reached its time entry limit.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(entry.date)||!Number.isFinite(entry.hours)||entry.hours<=0||entry.hours>24||entry.note.length>500)throw Error('Check the date, hours and note.');
  if(entry.memberId&&!data.members.some(member=>member.id===entry.memberId))throw Error('Choose a team member in this workspace.');
  const record={...entry,id:crypto.randomUUID(),note:entry.note.trim()};
  return {...data,jobs:data.jobs.map(job=>job.id===projectId?{...job,tasks:job.tasks.map(item=>item.id===taskId?{...item,timeEntries:[...(item.timeEntries||[]),record]}:item)}:job)};
}

export function projectTimeSummary(data:Workspace,projectId:string){
  const entries=projectFor(data,projectId).tasks.flatMap(task=>task.timeEntries||[]);
  return {total:entries.reduce((sum,entry)=>sum+entry.hours,0),billable:entries.filter(entry=>entry.billable).reduce((sum,entry)=>sum+entry.hours,0),entries:entries.length};
}
