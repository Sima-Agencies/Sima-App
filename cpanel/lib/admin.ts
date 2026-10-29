import {env} from '@sima/runtime';
import type {SimaUser} from '../app/auth';
import {getDb} from '../db';
import {hubAudit} from '../db/schema';
export const isSimaAdmin=(u:SimaUser|null)=>!!(u&&env.SIMA_ADMIN_EMAIL&&u.email.toLowerCase()===env.SIMA_ADMIN_EMAIL.toLowerCase());
export async function audit(u:SimaUser,action:string,target:string,reason:string){await getDb().insert(hubAudit).values({id:crypto.randomUUID(),actorId:u.userId,action,target,reason,at:new Date().toISOString()});}
