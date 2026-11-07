import {env} from 'cloudflare:workers';
import {sessionCookie,cookieValue,hash,cookie} from '../../../../lib/native-login';
export async function GET(request:Request){const token=cookieValue(request.headers.get('cookie')||'',sessionCookie);if(token&&env.DB)await env.DB.prepare('DELETE FROM sima_login_sessions WHERE token_hash=?').bind(await hash(token)).run();
 return new Response(null,{status:302,headers:{Location:'/signout-with-chatgpt?return_to=%2F','Set-Cookie':cookie(sessionCookie,'',0),'Cache-Control':'no-store'}});}
