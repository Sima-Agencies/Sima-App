// Controller: HTTP in/out only. Rules live in lib/auth/auth-service.ts.
import {signupSchema} from '../../../../lib/signup';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {throttle} from '../../../../lib/native-login';
import {registerAccount} from '../../../../lib/auth/auth-service';

const json=(body:unknown,status:number,headers?:HeadersInit)=>Response.json(body,{status,headers});

export async function POST(request:Request){
  if(!isSameOrigin(request))return json({error:'Open the SIMA sign-up page to create an account.'},403);
  try{
    if(!await throttle(request))return json({error:'Too many attempts. Please try again in 15 minutes.'},429);
    const checked=signupSchema.safeParse(await readBoundedJson(request,4096));
    if(!checked.success)return json({error:'Add your name, business and email. Use a password of at least 12 characters and matching confirmation.'},400);
    const result=await registerAccount(checked.data);
    if(!result.ok)return json({error:'This email cannot be registered. Please sign in or contact SIMA.'},409);
    return json({url:result.session.url},201,{'Set-Cookie':result.session.cookie,'Cache-Control':'no-store'});
  }catch{return json({error:'We could not create the account. If it already exists, sign in; otherwise try again.'},400);}
}
