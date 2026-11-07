import { and,eq } from 'drizzle-orm';
import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaceAccess } from '../../../db/schema';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});
 try{const a=await resolveWorkspace(request,u);const db=getDb();const shared=u.emailVerified===false?[]:await db.select().from(workspaceAccess).where(eq(workspaceAccess.email,u.email.toLowerCase()));
 const members=a.role==='owner'?await db.select().from(workspaceAccess).where(eq(workspaceAccess.workspaceId,a.key)):[];
 return Response.json({shared,members,role:a.role,emailVerified:u.emailVerified!==false},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Workspace access unavailable.'},{status:403});}
}
export async function POST(request:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const a=await resolveWorkspace(request,u);if(a.role!=='owner'||a.demo)return Response.json({error:'Manage access from your own business workspace.'},{status:403});
 const body=z.object({email:z.string().email().max(160),role:z.enum(['editor','viewer','sima']),remove:z.boolean().optional()}).parse(await readBoundedJson(request,4000));
 const db=getDb(),email=body.email.toLowerCase();
 if(email===u.email.toLowerCase())return Response.json({error:'You already own this workspace.'},{status:400});
 if(body.remove)await db.delete(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,a.key),eq(workspaceAccess.email,email)));
 else await db.insert(workspaceAccess).values({id:crypto.randomUUID(),workspaceId:a.key,email,role:body.role,createdAt:new Date().toISOString()}).onConflictDoUpdate({target:[workspaceAccess.workspaceId,workspaceAccess.email],set:{role:body.role}});
 return Response.json({ok:true,url:new URL('/?workspace='+encodeURIComponent(a.key),request.url).href});
 }catch{return Response.json({error:'Unable to update access. Check the email and try again.'},{status:400});}
}
