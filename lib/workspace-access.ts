import { and,eq } from 'drizzle-orm';
import { getDb } from '../db';
import { workspaceAccess,hubAccounts } from '../db/schema';
import type { ChatGPTUser } from '../app/chatgpt-auth';
export async function resolveWorkspace(request:Request,user:ChatGPTUser){
 const selected=new URL(request.url).searchParams.get('workspace')||'';
 const key=(!selected||selected===user.userId)?user.userId:selected==='demo'?user.userId+':demo:luleka':selected;
 const [account]=await getDb().select().from(hubAccounts).where(eq(hubAccounts.workspaceId,key)).limit(1);if(account?.state==='suspended')throw Error('suspended');
 if(!selected||selected===user.userId)return {key:user.userId,role:'owner',demo:false};
 if(selected==='demo')return {key:user.userId+':demo:luleka',role:'owner',demo:true};
 if(user.emailVerified===false)throw Error('forbidden');
 const [grant]=await getDb().select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,selected),eq(workspaceAccess.email,user.email.toLowerCase()))).limit(1);
 if(!grant)throw Error('forbidden');
 return {key:selected,role:grant.role,demo:false};
}
