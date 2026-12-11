import {z} from 'zod';
import {and,eq} from 'drizzle-orm';
import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {getDb} from '../../../db';
import {workspaces} from '../../../db/schema';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {isSameOrigin,readBoundedJson} from '../../../lib/request-security';
import {profileDraftSchema,publicProfileSchema} from '../../../lib/profile-schema';
import {workspaceSchema,emptyWorkspace} from '../../../lib/workspace';
import {lulekaDemo} from '../../../lib/luleka-demo';
import {profileService,publicProfileId} from '../../../lib/profile-service';
import {catalogueFromProfile} from '../../../lib/catalogue-from-profile';
import {serializeWorkspace} from '../../../lib/workspace-storage';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});try{const a=await resolveWorkspace(request,u);return Response.json({configured:!!env.PROFILE_SERVICE_URL,previewUrl:env.PROFILE_SERVICE_URL?env.PROFILE_SERVICE_URL+'/luleka-farming-demo':'',demo:a.demo},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'No access.'},{status:403});}}
export async function POST(request:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const a=await resolveWorkspace(request,u);if(a.role!=='owner')return Response.json({error:'Only the business owner can publish a public profile.'},{status:403});
 const body=z.object({revision:z.number().int().min(0),action:z.enum(['publish','unpublish']),confirmPublic:z.literal(true),profile:publicProfileSchema.optional(),googlePlaceId:profileDraftSchema.shape.googlePlaceId}).parse(await readBoundedJson(request,1500000));
 const db=getDb(),[row]=await db.select().from(workspaces).where(eq(workspaces.userId,a.key)).limit(1);
 if((row?.revision||0)!==body.revision)return Response.json({error:'New workspace changes exist. Refresh before publishing.'},{status:409});
 let data=row?workspaceSchema.parse(JSON.parse(row.data)):a.demo?lulekaDemo():emptyWorkspace();
 const id=await publicProfileId(a.key,a.demo),at=new Date().toISOString();
 const profile=body.action==='publish'?publicProfileSchema.parse({...body.profile,demo:a.demo}):undefined;
 const result=await profileService('/api/control',{action:body.action,id,profile}) as {url?:string};
 if(profile){
  data=catalogueFromProfile(data,profile);
  data.brand={...data.brand,business:profile.name,tagline:profile.tagline,about:profile.bio,primary:profile.primary,accent:profile.accent,logo:profile.logo||data.brand.logo};
 }
 data.publicProfile={...data.publicProfile,...profile,...(body.googlePlaceId!==undefined?{googlePlaceId:body.googlePlaceId}:{}),publishedUrl:body.action==='publish'?result.url||'':'',publishedAt:at};
 const changed=row?await db.update(workspaces).set({data:serializeWorkspace(data),revision:row.revision+1,updatedAt:at}).where(and(eq(workspaces.userId,a.key),eq(workspaces.revision,body.revision))).returning():await db.insert(workspaces).values({userId:a.key,data:serializeWorkspace(data),revision:1,updatedAt:at}).onConflictDoNothing().returning();
 if(!changed.length)return Response.json({error:'Profile service updated, but newer workspace changes arrived. Refresh to reconcile your publication.'},{status:409});
 return Response.json({ok:true,url:result.url});
 }catch(e){return Response.json({error:e instanceof z.ZodError?'Review the profile fields and publication confirmation.':e instanceof Error?e.message:'Publishing failed.'},{status:400});}
}
