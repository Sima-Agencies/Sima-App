import {env} from 'cloudflare:workers';
import {and,eq,desc} from 'drizzle-orm';
import {z} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {getDb} from '../../../db';
import {hubUsers,hubAccounts,hubAudit,workspaces} from '../../../db/schema';
import {isSimaAdmin,audit} from '../../../lib/admin';
import {readBoundedJson,isSameOrigin} from '../../../lib/request-security';
import {workspaceSchema} from '../../../lib/workspace';
import {profileService} from '../../../lib/profile-service';
export const dynamic='force-dynamic';
export async function GET(){const u=await getChatGPTUser();if(!isSimaAdmin(u))return Response.json({error:'Sima admin access required.'},{status:403});try{const db=getDb();const users=await db.select().from(hubUsers).limit(1000),accounts=await db.select().from(hubAccounts).limit(1000),history=await db.select().from(hubAudit).orderBy(desc(hubAudit.at)).limit(100);
 const businesses=await env.DB!.prepare("SELECT user_id AS id,json_extract(data,'$.brand.business') AS business,json_array_length(data,'$.invoices') AS invoices,json_array_length(data,'$.jobs') AS jobs,updated_at AS updatedAt FROM sima_workspaces WHERE instr(user_id,':demo:luleka')=0 ORDER BY updated_at DESC LIMIT 200").all();
 const requests=await env.DB!.prepare("SELECT w.user_id AS workspaceId,json_extract(w.data,'$.brand.business') AS business,json_extract(p.value,'$.id') AS id,json_extract(p.value,'$.title') AS title,json_extract(p.value,'$.lead') AS lead,json_extract(p.value,'$.waiting') AS waiting,json_extract(p.value,'$.nextUpdate') AS nextUpdate FROM sima_workspaces w,json_each(w.data,'$.clientProjects') p WHERE instr(w.user_id,':demo:luleka')=0 LIMIT 500").all();
 const fileCounts=await env.DB!.prepare('SELECT category,COUNT(*) AS count FROM sima_private_files GROUP BY category').all();let publicData:unknown={profiles:[],reviews:[]};let publicError='';try{publicData=await profileService('/api/control');}catch(e){publicError=e instanceof Error?e.message:'Profile service unavailable';}
 return Response.json({users,accounts,history,businesses:businesses.results,requests:requests.results,fileCounts:fileCounts.results,publicData,publicError},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Unable to load the admin overview.'},{status:503});}}
export async function POST(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u)return Response.json({error:'Sima admin access required.'},{status:403});if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});try{
 const b=z.object({action:z.enum(['account','project','moderate']),target:z.string().min(1).max(200),reason:z.string().trim().min(10).max(1000),state:z.enum(['active','suspended']).optional(),projectId:z.string().max(200).optional(),waiting:z.enum(['sima','client','approval','complete']).optional(),moderation:z.enum(['Spam','Personal data','Abusive content','Restore']).optional()}).parse(await readBoundedJson(request,5000));const db=getDb(),at=new Date().toISOString();await audit(u,'requested:'+b.action,b.target,b.reason);
 if(b.action==='account'){if(!b.state||b.target===u.userId)throw Error('You cannot suspend your own admin workspace.');await db.insert(hubAccounts).values({workspaceId:b.target,state:b.state,reason:b.reason,updatedAt:at}).onConflictDoUpdate({target:hubAccounts.workspaceId,set:{state:b.state,reason:b.reason,updatedAt:at}});}
 if(b.action==='project'){const [row]=await db.select().from(workspaces).where(eq(workspaces.userId,b.target)).limit(1);if(!row||!b.waiting)throw Error('Workspace unavailable.');const data=workspaceSchema.parse(JSON.parse(row.data)),p=data.clientProjects.find(p=>p.id===b.projectId);if(!p)throw Error('Project unavailable.');p.waiting=b.waiting;p.messages.push({id:crypto.randomUUID(),author:'Sima administrator',body:'Project status updated by Sima. '+b.reason,at,internal:false});const changed=await db.update(workspaces).set({data:JSON.stringify(data),revision:row.revision+1,updatedAt:at}).where(and(eq(workspaces.userId,b.target),eq(workspaces.revision,row.revision))).returning();if(!changed.length)return Response.json({error:'A new project update arrived. Refresh and retry.'},{status:409});}
 if(b.action==='moderate'){if(!b.moderation)throw Error('Choose a moderation reason.');await profileService('/api/control',{action:'moderate',id:b.target,reason:b.moderation});}
 await audit(u,b.action+':'+(b.state||b.waiting||b.moderation),b.target+(b.projectId?'/'+b.projectId:''),b.reason);return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof z.ZodError?'A reason of at least 10 characters and valid action are required.':e instanceof Error?e.message:'Unable to apply the admin action.'},{status:400});}}
