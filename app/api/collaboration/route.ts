import { and,eq } from 'drizzle-orm';
import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaces } from '../../../db/schema';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
import { emptyWorkspace,workspaceSchema } from '../../../lib/workspace';
import { lulekaDemo } from '../../../lib/luleka-demo';
import {serializeWorkspace} from '../../../lib/workspace-storage';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in required.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{
 const a=await resolveWorkspace(request,user);if(a.role==='viewer')return Response.json({error:'View-only access.'},{status:403});
 const body=z.object({revision:z.number().int().min(0),projectId:z.string().max(200),action:z.enum(['create','message','review','proof','milestone','update','change','impact','team','charge']),text:z.string().max(4000).default(''),id:z.string().max(200).default(''),url:z.string().max(4000).default(''),status:z.string().max(40).default(''),internal:z.boolean().default(false),due:z.string().max(40).default(''),start:z.string().max(40).default(''),owner:z.string().max(200).default(''),amount:z.number().min(0).max(100000000).default(0)}).parse(await readBoundedJson(request,12000));
 const staff=a.role==='sima'||a.demo;
 if(['proof','milestone','update','impact','team','charge'].includes(body.action)&&!staff)return Response.json({error:'Only the assigned Sima team can change delivery records.'},{status:403});
 if(body.internal&&!staff)return Response.json({error:'Internal notes are restricted to Sima.'},{status:403});
 if(body.action==='review'&&a.role==='sima')return Response.json({error:'Client approval must come from the client.'},{status:403});
 const db=getDb(),[row]=await db.select().from(workspaces).where(eq(workspaces.userId,a.key)).limit(1);
 const data=row?workspaceSchema.parse(JSON.parse(row.data)):a.demo?lulekaDemo():emptyWorkspace();
 if((row?.revision||0)!==body.revision)return Response.json({error:'New updates are available. Refresh this workspace before posting.'},{status:409});
 const at=new Date().toISOString(),id=crypto.randomUUID();
 if(body.action==='create')data.clientProjects.push({id,title:body.text.slice(0,200)||'New service request',brief:body.url,lead:'Awaiting Sima assignment',due:'',nextUpdate:'',waiting:'sima',team:[],milestones:[],messages:[{id:crypto.randomUUID(),author:user.displayName,body:'Service request created.',at,internal:false}],proofs:[],changes:[],charges:[]});
 else{
 const p=data.clientProjects.find(p=>p.id===body.projectId);if(!p)return Response.json({error:'Project not found.'},{status:404});
 if(body.action==='message'){if(!body.text.trim())throw Error();p.messages.push({id,author:user.displayName,body:body.text,at,internal:body.internal});}
 if(body.action==='review'){
 const proof=p.proofs.find(x=>x.id===body.id);if(!proof||!['approved','changes'].includes(body.status))throw Error();
 if(proof.status==='approved')return Response.json({error:'This version is already approved. Request a new version for further changes.'},{status:400});
 proof.status=body.status as 'approved'|'changes';proof.feedback=body.text;proof.reviewer=user.displayName;proof.reviewedAt=at;p.waiting='sima';
 p.messages.push({id,author:user.displayName,body:`${proof.title} v${proof.version}: ${body.status}. ${body.text}`,at,internal:false});
 }
 if(body.action==='proof'){
 if(body.url.length>1000)throw Error();const url=new URL(body.url);if(!['https:','http:'].includes(url.protocol))throw Error();
 const version=Math.max(0,...p.proofs.filter(x=>x.title===body.text).map(x=>x.version))+1;
 p.proofs.push({id,title:body.text.slice(0,200),version,url:url.href,status:'pending',feedback:'',reviewer:'',reviewedAt:''});p.waiting='approval';
 }
 if(body.action==='team'){if(!body.text.trim()||!body.owner.trim())throw Error();p.team.push({name:body.text.slice(0,200),role:body.owner});}
 if(body.action==='charge'){if(!['quoted','invoiced','paid'].includes(body.status))throw Error();p.charges.push({id,title:body.text.slice(0,200),amount:body.amount,status:body.status as 'quoted'|'invoiced'|'paid'});}
 if(body.action==='milestone'){
 if(body.id){const m=p.milestones.find(x=>x.id===body.id);if(m)m.done=!m.done;}
 else{if(!/^\d{4}-\d{2}-\d{2}$/.test(body.start)||!/^\d{4}-\d{2}-\d{2}$/.test(body.due)||body.due<body.start)throw Error();p.milestones.push({id,title:body.text.slice(0,200),start:body.start,due:body.due,owner:body.owner,done:false});}
 }
 if(body.action==='update'){if(!['sima','client','approval','complete'].includes(body.status))throw Error();p.waiting=body.status as typeof p.waiting;p.lead=body.owner;p.nextUpdate=body.due;p.messages.push({id,author:user.displayName,body:body.text||'Project status updated.',at,internal:false});}
 if(body.action==='change'){if(!body.text.trim())throw Error();p.changes.push({id,description:body.text,at,status:'requested',impact:''});p.waiting='sima';}
 if(body.action==='impact'){const c=p.changes.find(x=>x.id===body.id);if(!c||!['reviewing','agreed'].includes(body.status))throw Error();c.impact=body.text;c.status=body.status as 'reviewing'|'agreed';}
 }
 const checked=workspaceSchema.parse(data);const changed=row?await db.update(workspaces).set({data:serializeWorkspace(checked),revision:row.revision+1,updatedAt:at}).where(and(eq(workspaces.userId,a.key),eq(workspaces.revision,body.revision))).returning():await db.insert(workspaces).values({userId:a.key,data:serializeWorkspace(checked),revision:1,updatedAt:at}).onConflictDoNothing().returning();
 if(!changed.length)return Response.json({error:'Another update arrived. Refresh and try again.'},{status:409});
 return Response.json({ok:true});
 }catch{return Response.json({error:'Unable to save this update. Review the fields and try again.'},{status:400});}
}
