import {isSimaAdmin} from '../../../lib/admin';
import {applyInternalAutomations} from '../../../lib/business-signals';
import { z } from 'zod';
import { and,eq } from 'drizzle-orm';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaces,hubUsers } from '../../../db/schema';
import { emptyWorkspace,workspaceSchema } from '../../../lib/workspace';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { lulekaDemo } from '../../../lib/luleka-demo';
import { invoiceAmounts,invoiceDetailsSchema } from '../../../lib/business-suite';
export const dynamic='force-dynamic';
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:Request){
 const user=await getChatGPTUser();if(!user)return response({error:'Sign in to open your workspace.'},401);
 try{await getDb().insert(hubUsers).values({id:user.userId,email:user.email,name:user.displayName,lastSeen:new Date().toISOString()}).onConflictDoUpdate({target:hubUsers.id,set:{name:user.displayName,email:user.email,lastSeen:new Date().toISOString()}});const access=await resolveWorkspace(request,user);const rows=await getDb().select().from(workspaces).where(eq(workspaces.userId,access.key)).limit(1);
 let data=rows[0]?workspaceSchema.parse(JSON.parse(rows[0].data)):access.demo?lulekaDemo():emptyWorkspace();
 if(!rows[0]&&!access.demo&&isSimaAdmin(user))data.brand={...data.brand,business:'SIMA Digital Agencies',tagline:'Specificity in Simplicity.',email:user.email,website:'https://simaagencies.co.za',primary:'#644c82',accent:'#d2fa20',logo:'/assets/sima-logo.png'};
 if(access.demo&&rows[0]){const raw=JSON.parse(rows[0].data),sample=lulekaDemo();if(!data.publicProfile.name)data.publicProfile=sample.publicProfile;if(!data.compliance.length)data.compliance=sample.compliance;}
 if(access.role==='sima')data={...emptyWorkspace(),brand:data.brand,clientProjects:data.clientProjects};
 else if(!access.demo)data={...data,clientProjects:data.clientProjects.map(p=>({...p,messages:p.messages.filter(m=>!m.internal)}))};
 return response({data,revision:rows[0]?.revision||0,updatedAt:rows[0]?.updatedAt||null,role:access.role,workspaceId:access.key,demo:access.demo});
 }catch(error){if(error instanceof Error&&error.message==='suspended')return response({error:'This workspace is temporarily suspended. Contact Sima for assistance.'},403);if(error instanceof Error&&error.message==='forbidden')return response({error:'You do not have access to this workspace.'},403);console.error('Workspace read failed',error instanceof Error?error.message:'Unknown database error');return response({error:'Your workspace could not be loaded. Please try again.'},503);}
}
export async function PUT(request:Request){
 const user=await getChatGPTUser();if(!user)return response({error:'Sign in before saving.'},401);
 if(!isSameOrigin(request))return response({error:'This request must come from your Sima workspace.'},403);
 try{const raw=await readBoundedJson(request,2000000);
 const access=await resolveWorkspace(request,user);if(!['owner','editor'].includes(access.role))return response({error:'Your role cannot edit business records.'},403);
 const parsed=z.object({revision:z.number().int().min(0),data:workspaceSchema}).safeParse(raw);
 if(!parsed.success)return response({error:'Some information is invalid or too large. Please review your changes.'},400);
 let {data}=parsed.data;const {revision}=parsed.data;const updatedAt=new Date().toISOString();const db=getDb();
 const [old]=await db.select().from(workspaces).where(eq(workspaces.userId,access.key)).limit(1);
 const previous=old?workspaceSchema.parse(JSON.parse(old.data)):access.demo?lulekaDemo():emptyWorkspace();
 // Collaboration changes use the role-checked action endpoint; preserve private notes.
 data.clientProjects=previous.clientProjects;
 // Older clients may omit additive private fields; do not erase them.
 if(data.crmDeals===undefined)data.crmDeals=previous.crmDeals;
 if(data.peopleRecords===undefined)data.peopleRecords=previous.peopleRecords;
 if(data.operatingRecords===undefined)data.operatingRecords=previous.operatingRecords;
 if(data.businessDetails===undefined)data.businessDetails=previous.businessDetails;
 if(data.automationSettings===undefined)data.automationSettings=previous.automationSettings;
 for(const j of data.jobs)for(const t of j.tasks){const oldTask=previous.jobs.find(p=>p.id===j.id)?.tasks.find(p=>p.id===t.id);if(t.source===undefined&&oldTask?.source)t.source=oldTask.source;}
 data=applyInternalAutomations(data,new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'}),updatedAt,()=>crypto.randomUUID());
 for(const issued of previous.invoices.filter(i=>i.status!=='draft')){
  const next=data.invoices.find(i=>i.id===issued.id);
  if(!next)return response({error:'Issued invoices cannot be deleted. Void the document instead.'},400);
  if(next.status==='draft')return response({error:'An issued invoice cannot return to draft.'},400);
  const core=(i:typeof issued)=>JSON.stringify({number:i.number,lines:i.lines,brand:i.brand,customer:i.customerSnapshot,title:i.title,due:i.dueDate,notes:i.notes,design:{...invoiceDetailsSchema.parse(i.details||{colour:i.brand.primary}),payments:[],events:[],voided:false}});
  if(core(next)!==core(issued))return response({error:'Issued invoice details are locked. Duplicate it to prepare a correction.'},400);
  if(issued.details?.voided&&!next.details?.voided)return response({error:'A voided invoice cannot be reactivated.'},400);
  if(issued.details?.payments.some(p=>!next.details?.payments.some(n=>JSON.stringify(n)===JSON.stringify(p))))return response({error:'Recorded payments cannot be removed or overwritten.'},400);
 }
 for(const i of data.invoices){const amounts=invoiceAmounts(i.lines,i.details);if(amounts.paid>amounts.total)return response({error:'Recorded payments cannot exceed the invoice total.'},400);if(i.status==='paid'&&i.details&&amounts.balance>0)return response({error:'Record the remaining payment before marking this invoice paid.'},400);}
 if(new Set(data.invoices.map(i=>i.number)).size!==data.invoices.length)return response({error:'Use a unique invoice number.'},400);
 const changed=revision===0?await db.insert(workspaces).values({userId:access.key,data:JSON.stringify(data),revision:1,updatedAt}).onConflictDoNothing().returning({revision:workspaces.revision})
 :await db.update(workspaces).set({data:JSON.stringify(data),revision:revision+1,updatedAt}).where(and(eq(workspaces.userId,access.key),eq(workspaces.revision,revision))).returning({revision:workspaces.revision});
 if(!changed.length)return response({error:'A newer workspace was saved in another tab. Export your current data before reloading to avoid losing unsaved edits.'},409);
 return response({revision:changed[0].revision,updatedAt,data:access.demo?data:{...data,clientProjects:data.clientProjects.map(p=>({...p,messages:p.messages.filter(m=>!m.internal)}))}});
 }catch(error){if(error instanceof Error&&error.message==='suspended')return response({error:'This workspace is temporarily suspended. Contact Sima for assistance.'},403);if(error instanceof Error&&error.message==='forbidden')return response({error:'You do not have access to this workspace.'},403);if(error instanceof SyntaxError||(error instanceof Error&&error.message==='invalid_json'))return response({error:'Invalid data format.'},400);if(error instanceof Error&&error.message==='payload_too_large')return response({error:'Workspace is too large.'},413);console.error('Workspace save failed',error instanceof Error?error.message:'Unknown database error');return response({error:'Your changes could not be saved. Please retry.'},503);}
}
