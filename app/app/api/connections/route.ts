import {and,eq} from 'drizzle-orm';
import {getDb} from '../../../db';
import {businessConnections,hubAudit} from '../../../db/schema';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {isSameOrigin,readBoundedJson} from '../../../lib/request-security';
import {connectionAction} from '../../../lib/business-connections';
export const dynamic='force-dynamic';
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:Request){
 const user=await getChatGPTUser();if(!user)return reply({error:'Sign in required.'},401);
 try{const a=await resolveWorkspace(request,user);if(a.role==='sima')return reply({error:'Business-owner access required.'},403);
 const records=await getDb().select().from(businessConnections).where(eq(businessConnections.workspaceId,a.key));
 return reply({records:records.map(({actorId,...r})=>({...r,data:JSON.parse(r.data)})),liveConnections:0});
 }catch{return reply({error:'Unable to load your connection records.'},403);}
}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return reply({error:'Sign in required.'},401);
 if(!isSameOrigin(request))return reply({error:'Open this action from your Hub.'},403);
 try{const a=await resolveWorkspace(request,user);if(a.role!=='owner')return reply({error:'Only the business owner can manage connection requests.'},403);
 const parsed=connectionAction.safeParse(await readBoundedJson(request,2000));if(!parsed.success)return reply({error:'Confirm the request and check the company registration format.'},400);
 const body=parsed.data,provider=body.action==='identity'?'identity':body.provider,id=a.key+':'+provider,at=new Date().toISOString();
 const db=getDb(),[previous]=await db.select().from(businessConnections).where(and(eq(businessConnections.workspaceId,a.key),eq(businessConnections.provider,provider))).limit(1);
 if(body.action==='withdraw'&&!previous)return reply({error:'No request to withdraw.'},404);
 const status=body.action==='identity'?'self_declared':body.action==='request'?'requested':'withdrawn';
 const details=body.action==='identity'?{legalName:body.legalName,registrationNumber:body.registrationNumber,source:'Business owner',verified:false}: {scope:'Pilot contact request only',noticeVersion:'2026-10-28',providerConsent:false};
 await db.batch([
 db.insert(businessConnections).values({id,workspaceId:a.key,provider,status,data:JSON.stringify(details),actorId:user.userId,updatedAt:at}).onConflictDoUpdate({target:businessConnections.id,set:{status,data:JSON.stringify(details),actorId:user.userId,updatedAt:at}}),
 db.insert(hubAudit).values({id:crypto.randomUUID(),actorId:user.userId,action:'connection:'+body.action,target:a.key,reason:provider+' · '+status+' · no provider connection authorised',at}),
 ]);
 return reply({status,message:body.action==='identity'?'Saved as owner-supplied information. Not CIPC verified.':body.action==='request'?'Pilot request recorded. No external account has been connected.':'Pilot request withdrawn. No provider access was granted.'});
 }catch(e){return reply({error:e instanceof Error&&e.message==='payload_too_large'?'Request too large.':'Unable to save the request. Please retry.'},400);}
}
