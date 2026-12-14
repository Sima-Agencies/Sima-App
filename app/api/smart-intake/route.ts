import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {workspaceService,WorkspaceServiceError} from '../../../lib/workspace/workspace-service';
import {readBoundedJson,isSameOrigin} from '../../../lib/request-security';
import {extract,normalPhone} from '../../../lib/intake/message';
import {crmDealSchema} from '../../../lib/crm';
import {operatingRecordSchema} from '../../../lib/business-records';
import {compactWorkspace} from '../../../lib/workspace-storage';
import type {Workspace} from '../../../lib/workspace';
import {appendTasks} from '../../../lib/task-actions';

const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const choice=z.object({
 action:z.enum(['lead','job','task','expense']),
 title:z.string().trim().min(2).max(150),
 customerName:z.string().trim().max(120).default(''),
 email:z.union([z.literal(''),z.string().email().max(160)]).default(''),
 phone:z.string().trim().max(40).default(''),
 due:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).default(''),
 amount:z.number().positive().max(1e12).optional(),
});
const body=z.discriminatedUnion('operation',[
 z.object({operation:z.literal('analyse'),text:z.string().trim().min(3).max(20_000),consent:z.literal(true)}),
 z.object({operation:z.literal('analyse-inbound'),id:z.string().uuid(),consent:z.literal(true),voiceDraft:z.string().trim().max(4000).optional()}),
 z.object({operation:z.literal('analyse-draft'),id:z.string().uuid(),consent:z.literal(true)}),
 z.object({operation:z.literal('create'),id:z.string().uuid(),choices:z.array(choice).min(1).max(4)}),
 z.object({operation:z.literal('discard'),id:z.string().uuid()}),
]);
const stamp=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});

export async function POST(request:Request) {
 if(!isSameOrigin(request))return response({error:'Open Smart intake in your workspace.'},403);
 const user=await getChatGPTUser();
 if(!user)return response({error:'Sign in first.'},401);
 const db=env.DB;
 if(!db)return response({error:'Intake storage is unavailable.'},503);
 try{
  const input=body.parse(await readBoundedJson(request,86_000));
  const access=await resolveWorkspace(request,user);
  if(access.demo||!['owner','editor'].includes(access.role))return response({error:'Open an editable business workspace.'},403);
  const now=Date.now(),at=new Date(now).toISOString();
  const audit=(action:string,id:string)=>db.prepare('INSERT INTO audit_log VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),access.key,user.userId,action,id,now);
  if(input.operation==='analyse'||input.operation==='analyse-inbound'||input.operation==='analyse-draft'){
   const count=await db.prepare('SELECT COUNT(*) AS n FROM audit_log WHERE workspace_id=? AND action=? AND occurred_at>?')
    .bind(access.key,'intake-reviewed',now-3_600_000).first<{n:number}>();
   if((count?.n??0)>=30)return response({error:'Intake limit reached. Try again in an hour.'},429);
   const identity=await workspaceService.load(request,user);
   const inbound=input.operation==='analyse-inbound'?await db.prepare(`SELECT id,source,sender,subject,extracted_text,expires_at
     FROM inbound_messages WHERE id=? AND workspace_id=? AND status IN ('new','reviewed') AND expires_at>?`)
    .bind(input.id,access.key,now).first<{id:string;source:string;sender:string;subject:string;extracted_text:string;expires_at:number}>():null;
   if(input.operation==='analyse-inbound'&&!inbound)return response({error:'This inbox message is no longer available.'},404);
   const voiceDraft=input.operation==='analyse-inbound'&&inbound?.source==='whatsapp'&&inbound.subject==='Voice note'?input.voiceDraft:'';
   const content=input.operation==='analyse'?input.text:[inbound?.subject,inbound?.sender,voiceDraft||inbound?.extracted_text].filter(Boolean).join('\n');
   const saved=input.operation==='analyse-draft'?await db.prepare("SELECT source_text,expires_at FROM intake_proposals WHERE id=? AND workspace_id=? AND status='review' AND source_text<>'' AND source_text NOT LIKE 'Inbox source:%' AND expires_at>?").bind(input.id,access.key,now).first<{source_text:string;expires_at:number}>():null;
   if(input.operation==='analyse-draft'&&!saved)return response({error:'This draft is no longer available.'},404);
   const cleaned=(saved?.source_text||content).normalize('NFKC').replaceAll('\r\n','\n').trim();
   const sourceText=inbound?'Inbox source: '+inbound.id+'\n'+cleaned:cleaned;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(inbound?'inbox:'+inbound.id:cleaned))),value=>value.toString(16).padStart(2,'0')).join('');
   const id=crypto.randomUUID();
   await db.batch([
    db.prepare(`INSERT INTO intake_proposals(id,workspace_id,source_hash,source_text,created_at,expires_at)
     VALUES(?,?,?,?,?,?) ON CONFLICT(workspace_id,source_hash) DO UPDATE SET
     source_text=excluded.source_text,expires_at=excluded.expires_at`)
     .bind(id,access.key,hash,sourceText,now,inbound?.expires_at||saved?.expires_at||now+30*86_400_000),
    audit('intake-reviewed',hash),
   ]);
   const row=await db.prepare('SELECT id FROM intake_proposals WHERE workspace_id=? AND source_hash=?').bind(access.key,hash).first<{id:string}>();
   const extraction=extract(cleaned,{today:stamp(),owner:identity.data.brand.business});
   if(inbound?.sender.includes('@'))extraction.customer.email=inbound.sender;
   if(inbound?.sender.startsWith('+'))extraction.customer.phone=inbound.sender;
   return response({id:row?.id,extraction,sourceText:cleaned});
  }
  const row=await db.prepare('SELECT source_hash AS hash,status,expires_at AS expiresAt,source_text AS sourceText FROM intake_proposals WHERE id=? AND workspace_id=?')
   .bind(input.id,access.key).first<{hash:string;status:string;expiresAt:number;sourceText:string}>();
  if(!row)return response({error:'This message is unavailable.'},404);
  if(input.operation==='discard'){
   await db.batch([db.prepare('UPDATE intake_proposals SET source_text=? WHERE id=? AND workspace_id=?').bind('',input.id,access.key),audit('intake-deleted',input.id)]);
   return response({ok:true});
  }
  if(row.expiresAt<=now||!row.sourceText)return response({error:'This message review expired. Paste it again to continue.'},409);
  if(row.status==='created')return response({error:'Records have already been created for this message.'},409);
  const before=await workspaceService.load(request,user);
  const ref='intake:'+row.hash;
  let data:Workspace={...before.data,contacts:[...before.data.contacts],crmDeals:[...(before.data.crmDeals||[])],jobs:[...before.data.jobs],operatingRecords:[...(before.data.operatingRecords||[])]};
  if([...data.jobs,...data.jobs.flatMap(job=>job.tasks),...(data.crmDeals||[]),...(data.operatingRecords||[])].some(item=>item.sourceRef===ref))return response({error:'Records have already been created for this message.'},409);
  if(new Set(input.choices.map(item=>item.action)).size!==input.choices.length)return response({error:'Choose each action only once.'},400);
  const contact=input.choices.find(item=>item.customerName||item.email||item.phone);
  let contactId='';
  if(contact){
   const phone=contact.phone?normalPhone(contact.phone):'';
   if(contact.phone&&!phone)return response({error:'Check the South African phone number.'},400);
   const candidates=data.contacts.filter(item=>contact.email&&item.email.toLowerCase()===contact.email.toLowerCase()||phone&&normalPhone(item.phone)===phone);
   if(candidates.length>1)return response({error:'More than one contact matches. Use one verified email address or phone number.'},400);
   contactId=candidates[0]?.id||'';
   if(!contactId&&contact.customerName&&(contact.email||phone)){
    if(data.contacts.length>=500)return response({error:'Your customer list has reached its limit.'},400);
    contactId=crypto.randomUUID();
    data.contacts.push({id:contactId,name:contact.customerName,company:'',email:contact.email,phone,address:''});
   }
  }
  let createdJob='';
  for(const item of [...input.choices].sort((left,right)=>Number(left.action==='task')-Number(right.action==='task'))){
   if(item.action==='task'){
    const target=createdJob||data.jobs.find(job=>contactId&&job.customerId===contactId&&job.status!=='completed')?.id||data.jobs.find(job=>job.title==='General Business Workspace')?.id;
    if(!target){
     if(data.jobs.length>=500)return response({error:'Choose an existing job. The job register is full.'},400);
     createdJob=crypto.randomUUID();
     data.jobs.push({id:createdJob,title:'General Business Workspace',customerId:'',quoteId:'',status:'planned',tasks:[],deliverables:[],createdAt:at,due:'',brief:''});
    }
    data=appendTasks(data,target||createdJob,[{sourceRef:ref,title:item.title,done:false,assignee:'',start:'',due:item.due,stage:'todo',priority:'medium'}]);
    continue;
   }
   const id=crypto.randomUUID();
   if(item.action==='lead'){
    if(!contactId)return response({error:'A lead needs a customer name and an email or phone number.'},400);
    if((data.crmDeals?.length||0)>=500)return response({error:'The lead register is full.'},400);
    data.crmDeals?.push(crmDealSchema.parse({id,title:item.title,contactId,source:'Pasted message',sourceRef:ref,nextFollowUp:item.due,createdAt:at}));
   }else if(item.action==='job'){
    if(data.jobs.length>=500)return response({error:'The job register is full.'},400);
    createdJob=id;
    data.jobs.push({id,title:item.title,quoteId:'',customerId:contactId,sourceRef:ref,tasks:[],status:'planned',due:item.due,createdAt:at,brief:'',deliverables:[]});
   }else{
    if(!item.due||!item.amount)return response({error:'An expense needs a confirmed date and amount.'},400);
    if((data.operatingRecords?.length||0)>=1000)return response({error:'The expense register is full.'},400);
    data.operatingRecords?.push(operatingRecordSchema.parse({id,kind:'expense',title:item.title,date:item.due,amount:item.amount,contactId,sourceRef:ref,status:'draft',createdAt:at}));
   }
  }
  const saved=await workspaceService.save(request,user,before.revision,data);
  const updates=[db.prepare('UPDATE intake_proposals SET status=? WHERE id=? AND workspace_id=?').bind('created',input.id,access.key),audit('intake-created',input.id)];
  const messageId=/^Inbox source: ([a-f0-9-]{36})\n/.exec(row.sourceText)?.[1];
  if(messageId)updates.push(db.prepare('UPDATE inbound_messages SET status=? WHERE id=? AND workspace_id=?').bind('reviewed',messageId,access.key));
  await db.batch(updates);
  return response({ok:true,data:compactWorkspace(saved.data),revision:saved.revision});
 }catch(error){
  if(error instanceof WorkspaceServiceError&&error.code==='conflict')return response({error:'Your workspace changed. Review and retry.'},409);
  if(error instanceof z.ZodError)return response({error:'Review the title, contact details, date and amount.'},400);
  console.error('Smart intake could not complete.');
  return response({error:'Could not complete this intake action.'},400);
 }
}
