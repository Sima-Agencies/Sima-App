import {env} from 'cloudflare:workers';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {verifyMaster,createSession,throttle} from '../../../../lib/native-login';
export async function POST(request:Request){
 if(!isSameOrigin(request))return Response.json({error:'Please sign in from the SIMA app.'},{status:403});
 try{if(!await throttle(request))return Response.json({error:'Too many attempts. Please try again in 15 minutes.'},{status:429});
 const b=await readBoundedJson(request,4096) as {email?:unknown,password?:unknown};
 if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length>256||b.email.toLowerCase()!==env.SIMA_MASTER_EMAIL?.toLowerCase()||!await verifyMaster(b.password))return Response.json({error:'Email or password is incorrect.'},{status:401});
 const session=await createSession(b.email,'SIMA Administrator','sima-master-administrator');return Response.json({url:'/admin'},{headers:{'Set-Cookie':session,'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Sign-in is temporarily unavailable. Please try again.'},{status:503});}
}
