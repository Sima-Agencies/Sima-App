import {env} from 'cloudflare:workers';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {verifyMaster,verifyPassword,createSession,throttle} from '../../../../lib/native-login';
export async function POST(request:Request){
 if(!isSameOrigin(request))return Response.json({error:'Please sign in from the SIMA app.'},{status:403});
 try{if(!await throttle(request))return Response.json({error:'Too many attempts. Please try again in 15 minutes.'},{status:429});
 const b=await readBoundedJson(request,4096) as {email?:unknown,password?:unknown};
 if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length>256)return Response.json({error:'Email or password is incorrect.'},{status:401});
 const email=b.email.trim().toLowerCase();let session:string,url='/business';
 if(email===env.SIMA_MASTER_EMAIL?.toLowerCase()){
 if(!await verifyMaster(b.password))return Response.json({error:'Email or password is incorrect.'},{status:401});session=await createSession(email,'SIMA Administrator','sima-master-administrator');url='/admin';
 }else{
 const account=await env.DB!.prepare('SELECT id,name,password_hash FROM sima_login_accounts WHERE email=?').bind(email).first<{id:string,name:string,password_hash:string}>();
 if(!account||!await verifyPassword(b.password,account.password_hash))return Response.json({error:'Email or password is incorrect.'},{status:401});session=await createSession(email,account.name,account.id,false);
 }
 return Response.json({url},{headers:{'Set-Cookie':session,'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Sign-in is temporarily unavailable. Please try again.'},{status:503});}
}
