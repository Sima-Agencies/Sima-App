import {env} from 'cloudflare:workers';
import type {ChatGPTUser} from '../app/chatgpt-auth';
import {getDb} from '../db';
import {hubAudit} from '../db/schema';
export const isSimaAdmin=(u:ChatGPTUser|null)=>!!(u&&u.emailVerified!==false&&[env.SIMA_ADMIN_EMAIL,env.SIMA_MASTER_EMAIL].filter(Boolean).some(email=>u.email.toLowerCase()===email?.toLowerCase()));
export async function audit(u:ChatGPTUser,action:string,target:string,reason:string){await getDb().insert(hubAudit).values({id:crypto.randomUUID(),actorId:u.userId,action,target,reason,at:new Date().toISOString()});}
