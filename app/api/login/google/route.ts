import {salesReturnPath} from '../../../../lib/login-destination';
import {env} from 'cloudflare:workers';
import {cookie,oauthCookie,randomToken} from '../../../../lib/native-login';
export async function GET(request:Request){if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET)return new Response('Google sign-in is awaiting secure administrator configuration.',{status:503});
 const destination=salesReturnPath(new URL(request.url).searchParams.get('returnTo'));
 // The state cookie is host-only. Start on the registered callback host when reached through a hosting alias.
 if(env.GOOGLE_REDIRECT_URI){
   const canonical=new URL(env.GOOGLE_REDIRECT_URI);
   if(canonical.origin!==new URL(request.url).origin){const start=new URL('/api/login/google',canonical.origin);start.searchParams.set('returnTo',destination);return Response.redirect(start.href,302);}
 }
 const state=randomToken(),verifier=randomToken(),digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))),challenge=btoa(String.fromCharCode(...digest)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const redirect=env.GOOGLE_REDIRECT_URI||new URL('/api/login/google/callback',request.url).href,url=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 url.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:redirect,response_type:'code',scope:'openid email profile',state,nonce:state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}).toString();
 return new Response(null,{status:302,headers:{Location:url.href,'Set-Cookie':cookie(oauthCookie,state+'.'+verifier+'.'+Date.now()+'.'+encodeURIComponent(destination),600),'Cache-Control':'no-store'}});
}
