import type { Task, Workspace } from './workspace';

export function appendTasks(data: Workspace, projectId: string, incoming: Omit<Task,'id'>[]): Workspace {
  if (!incoming.length || incoming.length > 5) throw Error('Add between one and five tasks at a time.');
  const jobs = [...data.jobs];
  let targetId = projectId || jobs[0]?.id;
  if (!targetId) {
    targetId = crypto.randomUUID();
    jobs.push({id:targetId,title:'General Business Workspace',brief:'Business operations and delivery',customerId:'',quoteId:'',status:'planned',tasks:[],deliverables:[],createdAt:new Date().toISOString(),due:''});
  }
  const project = jobs.find(j=>j.id===targetId);
  if (!project) throw Error('Choose an existing project before adding tasks.');
  if (project.tasks.length + incoming.length > 50) throw Error('This project can hold up to 50 tasks.');
  const tasks = incoming.map(t=>({...t,id:crypto.randomUUID(),title:t.title.trim()}));
  if (tasks.some(t=>!t.title || t.title.length>240 || (t.start&&t.due&&t.due<t.start))) throw Error('Check task titles and date ranges.');
  return {...data,jobs:jobs.map(j=>j.id===targetId?{...j,tasks:[...j.tasks,...tasks],status:j.status==='completed'?'in_progress':j.status}:j)};
}
