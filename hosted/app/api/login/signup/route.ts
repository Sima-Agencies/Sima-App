import {env} from 'cloudflare:workers';
import {signupSchema} from '../../../../lib/signup';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {passwordRecord,createSession,throttle} from '../../../../lib/native-login';
import {emptyWorkspace} from '../../../../lib/workspace';
export async function POST(request:Request){if(!isSameOrigin(request))return Response.json({error:'Open the SIMA sign-up page to create an account.'},{status:403});try{
 if(!await throttle(request))return Response.json({error:'Too many attempts. Please try again in 15 minutes.'},{status:429});
 const checked=signupSchema.safeParse(await readBoundedJson(request,4096));if(!checked.success)return Response.json({error:'Add your name, business and email. Use a password of at least 12 characters and matching confirmation.'},{status:400});
 const b=checked.data;if([env.SIMA_MASTER_EMAIL,env.SIMA_ADMIN_EMAIL].some(e=>e?.toLowerCase()===b.email))return Response.json({error:'This email cannot be registered. Please sign in or contact SIMA.'},{status:409});
 const previous=await env.DB!.prepare('SELECT id FROM sima_hub_users WHERE lower(email)=? LIMIT 1').bind(b.email).first();if(previous)return Response.json({error:'This email cannot be registered. Please sign in or contact SIMA.'},{status:409});
 const id='password:'+crypto.randomUUID(),at=new Date().toISOString(),record=await passwordRecord(b.password),data=emptyWorkspace();data.brand={...data.brand,business:b.business,email:b.email};data.members=[{id:crypto.randomUUID(),name:b.name,email:b.email,role:'Business owner'}];
 await env.DB!.batch([env.DB!.prepare('INSERT INTO sima_login_accounts(id,email,name,password_hash,email_verified,created_at) VALUES(?,?,?,?,0,?)').bind(id,b.email,b.name,record,at),env.DB!.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').bind(id,JSON.stringify(data),at)]);
 const session=await createSession(b.email,b.name,id,false);return Response.json({url:'/business'},{status:201,headers:{'Set-Cookie':session,'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'We could not create the account. If it already exists, sign in; otherwise try again.'},{status:400});}}
