import { and,eq } from 'drizzle-orm';
import {env} from 'cloudflare:workers';
import { getDb } from '../db';
import { workspaceAccess,hubAccounts,hubUsers,workspaces } from '../db/schema';
import type { ChatGPTUser } from '../app/chatgpt-auth';
import {workspaceSchema} from './workspace';

// The original SIMA owner used Google sign-in for the populated workspace. The
// master administrator later signed in with a password, creating a second empty
// workspace. Resolve both sign-ins to the populated record without moving or
// deleting invoices, private files, links, or booking records.
export async function primarySimaWorkspace(user:ChatGPTUser){
 if(!user.emailVerified||!env.SIMA_MASTER_EMAIL||user.email.toLowerCase()!==env.SIMA_MASTER_EMAIL.toLowerCase())return '';
 const sourceOwnerEmail=env.SIMA_SOURCE_OWNER_EMAIL?.trim().toLowerCase();
 if(!sourceOwnerEmail)return '';
 const db=getDb();
 const owners=await db.select({id:hubUsers.id}).from(hubUsers).where(eq(hubUsers.email,sourceOwnerEmail));
 const candidates=[] as {id:string,count:number}[];
 for(const owner of owners){
  const [row]=await db.select({data:workspaces.data}).from(workspaces).where(eq(workspaces.userId,owner.id)).limit(1);
  if(!row)continue;
  const parsed=workspaceSchema.safeParse(JSON.parse(row.data));
  if(!parsed.success)continue;
  const business=parsed.data.brand.business.trim().toLowerCase();
  if(business!=='sima digital agencies'||parsed.data.brand.email.toLowerCase()!==user.email.toLowerCase())continue;
  candidates.push({id:owner.id,count:parsed.data.invoices.length+parsed.data.quotes.length});
 }
 candidates.sort((a,b)=>b.count-a.count);
 return candidates.length===1||candidates[0]?.count>candidates[1]?.count?candidates[0]?.id||'':'';
}
export async function resolveWorkspace(request:Request,user:ChatGPTUser){
 const selected=new URL(request.url).searchParams.get('workspace')||'';
 const primary=(!selected||selected===user.userId)?await primarySimaWorkspace(user):'';
 const key=(!selected||selected===user.userId)?primary||user.userId:selected==='demo'?user.userId+':demo:luleka':selected;
 const [account]=await getDb().select().from(hubAccounts).where(eq(hubAccounts.workspaceId,key)).limit(1);if(account?.state==='suspended')throw Error('suspended');
 if(!selected||selected===user.userId)return {key,role:'owner',demo:false};
 if(selected==='demo')return {key:user.userId+':demo:luleka',role:'owner',demo:true};
 if(user.emailVerified===false)throw Error('forbidden');
 const [grant]=await getDb().select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId,selected),eq(workspaceAccess.email,user.email.toLowerCase()))).limit(1);
 if(!grant)throw Error('forbidden');
 return {key:selected,role:grant.role,demo:false};
}
