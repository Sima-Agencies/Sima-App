import {adminOverview} from '../../../lib/admin-overview';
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
import {serializeWorkspace} from '../../../lib/workspace-storage';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u))return Response.json({error:'Sima admin access required.'},{status:403});try{return Response.json(await adminOverview(Math.max(0,Math.min(10000,Math.floor(Number(new URL(request.url).searchParams.get('page'))||0))),new URL(request.url).searchParams.get('public')==='1'),{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Unable to load admin records. Please retry.'},{status:503});}}
export async function POST(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u)return Response.json({error:'Sima admin access required.'},{status:403});if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});try{
 const b=z.object({action:z.enum(['account','project','moderate']),target:z.string().min(1).max(200),reason:z.string().trim().min(10).max(1000),state:z.enum(['active','suspended']).optional(),projectId:z.string().max(200).optional(),waiting:z.enum(['sima','client','approval','complete']).optional(),moderation:z.enum(['Spam','Personal data','Abusive content','Restore']).optional()}).parse(await readBoundedJson(request,5000));const db=getDb(),at=new Date().toISOString();await audit(u,'requested:'+b.action,b.target,b.reason);
 if(b.action==='account'){if(!b.state||b.target===u.userId)throw Error('You cannot suspend your own admin workspace.');await db.insert(hubAccounts).values({workspaceId:b.target,state:b.state,reason:b.reason,updatedAt:at}).onConflictDoUpdate({target:hubAccounts.workspaceId,set:{state:b.state,reason:b.reason,updatedAt:at}});}
 if(b.action==='project'){const [row]=await db.select().from(workspaces).where(eq(workspaces.userId,b.target)).limit(1);if(!row||!b.waiting)throw Error('Workspace unavailable.');const data=workspaceSchema.parse(JSON.parse(row.data)),p=data.clientProjects.find(p=>p.id===b.projectId);if(!p)throw Error('Project unavailable.');p.waiting=b.waiting;p.messages.push({id:crypto.randomUUID(),author:'Sima administrator',body:'Project status updated by Sima. '+b.reason,at,internal:false});const changed=await db.update(workspaces).set({data:serializeWorkspace(data),revision:row.revision+1,updatedAt:at}).where(and(eq(workspaces.userId,b.target),eq(workspaces.revision,row.revision))).returning();if(!changed.length)return Response.json({error:'A new project update arrived. Refresh and retry.'},{status:409});}
 if(b.action==='moderate'){if(!b.moderation)throw Error('Choose a moderation reason.');await profileService('/api/control',{action:'moderate',id:b.target,reason:b.moderation});}
 await audit(u,b.action+':'+(b.state||b.waiting||b.moderation),b.target+(b.projectId?'/'+b.projectId:''),b.reason);return Response.json({ok:true});
 }catch(e){return Response.json({error:e instanceof z.ZodError?'A reason of at least 10 characters and valid action are required.':e instanceof Error?e.message:'Unable to apply the admin action.'},{status:400});}}


