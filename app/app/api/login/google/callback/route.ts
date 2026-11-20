import {env} from 'cloudflare:workers';
import {BUSINESS_HOME,salesReturnPath} from '../../../../../lib/login-destination';
import {cookie,cookieValue,oauthCookie,createSession} from '../../../../../lib/native-login';
export async function GET(request:Request){const expired=cookie(oauthCookie,'',0);try{
 const q=new URL(request.url).searchParams,[state,verifier,at,destination]=cookieValue(request.headers.get('cookie')||'',oauthCookie).split('.');
 if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET||!state||q.get('state')!==state||!verifier||!Number.isFinite(Number(at))||Date.now()-Number(at)>600000||Date.now()<Number(at)||!q.get('code'))throw Error('Invalid state');
 const redirect=env.GOOGLE_REDIRECT_URI||new URL('/api/login/google/callback',request.url).href;
 const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,code:q.get('code')!,code_verifier:verifier,grant_type:'authorization_code',redirect_uri:redirect}),signal:AbortSignal.timeout(15000)});
 const token=await tokenResponse.json() as {access_token?:string};if(!tokenResponse.ok||!token.access_token)throw Error('Token exchange failed');
 const profileResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(15000)}),profile=await profileResponse.json() as {sub?:string,email?:string,email_verified?:boolean,name?:string,hd?:string};
 if(!profileResponse.ok||!profile.sub||!profile.email||!profile.email_verified)throw Error('Verified email required');
 const email=profile.email.toLowerCase(),authoritative=email.endsWith('@gmail.com')||!!profile.hd&&email.endsWith('@'+profile.hd.toLowerCase());
 if(!authoritative)throw Error('Administrator requires authoritative Google identity');
 // Unauthoritative third-party email identities must not inherit an existing account.
 const session=await createSession(email,profile.name||email,'google:'+profile.sub,authoritative);
 const headers=new Headers({Location:destination?salesReturnPath(decodeURIComponent(destination)):BUSINESS_HOME,'Cache-Control':'no-store'});headers.append('Set-Cookie',session);headers.append('Set-Cookie',expired);return new Response(null,{status:302,headers});
 }catch{return new Response(null,{status:302,headers:{Location:'/login?error=google','Set-Cookie':expired,'Cache-Control':'no-store'}});}}
