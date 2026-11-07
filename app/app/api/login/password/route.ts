// Controller: HTTP in/out only. Rules live in lib/auth/auth-service.ts.
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {throttle} from '../../../../lib/native-login';
import {loginWithPassword} from '../../../../lib/auth/auth-service';

const json=(body:unknown,status:number,headers?:HeadersInit)=>Response.json(body,{status,headers});
const BAD_CREDENTIALS='Email or password is incorrect.';

export async function POST(request:Request){
  if(!isSameOrigin(request))return json({error:'Please sign in from the SIMA app.'},403);
  try{
    if(!await throttle(request))return json({error:'Too many attempts. Please try again in 15 minutes.'},429);
    const b=await readBoundedJson(request,4096) as {email?:unknown,password?:unknown};
    if(typeof b.email!=='string'||typeof b.password!=='string'||b.password.length>256)return json({error:BAD_CREDENTIALS},401);
    const result=await loginWithPassword(b.email.trim().toLowerCase(),b.password);
    if(!result)return json({error:BAD_CREDENTIALS},401);
    return json({url:result.url},200,{'Set-Cookie':result.cookie,'Cache-Control':'no-store'});
  }catch{return json({error:'Sign-in is temporarily unavailable. Please try again.'},503);}
}
