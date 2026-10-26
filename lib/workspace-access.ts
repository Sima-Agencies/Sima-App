import { and,eq } from 'drizzle-orm';
import { getDb } from '../db';
import { workspaceAccess } from '../db/schema';
import type { ChatGPTUser } from '../app/chatgpt-auth';
export async function resolveWorkspace(request:Request,user:ChatGPTUser){
 const selected=new URL(request.url).searchParams.get('workspace')||'';
 if(!selected||selected===user.userId)return {key:user.userId,role:'owner',demo:false};
 if(selected==='demo')return {key:user.userId+':demo:luleka',role:'owner',demo:true};
 const [grant]=await getDb().select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,selected),eq(workspaceAccess.email,user.email.toLowerCase()))).limit(1);
 if(!grant)throw Error('forbidden');
 return {key:selected,role:grant.role,demo:false};
}
