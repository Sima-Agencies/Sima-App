import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {isSameOrigin,readBoundedJson} from '../../../lib/request-security';
import {pushEndpointAllowed,sendWorkspacePush} from '../../../lib/browser-push';
import {z} from 'zod';
export async function GET(){const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in required'},{status:401});return Response.json({publicKey:env.VAPID_PUBLIC_KEY||'',configured:!!env.VAPID_PRIVATE_JWK},{headers:{'Cache-Control':'no-store'}})}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in required'},{status:401});if(!isSameOrigin(request))return Response.json({error:'Invalid origin'},{status:403});
 try{const access=await resolveWorkspace(request,user);if(access.demo||!['owner','editor'].includes(access.role))return Response.json({error:'Open your private business workspace'},{status:403});
 const input=z.object({action:z.enum(['subscribe','unsubscribe','test']),endpoint:z.string().max(2500).optional()}).parse(await readBoundedJson(request,4000));
 if(input.action==='test')return Response.json(await sendWorkspacePush(access.key));
 if(!input.endpoint||!pushEndpointAllowed(input.endpoint))return Response.json({error:'Unsupported push service'},{status:400});
 if(input.action==='unsubscribe')await env.DB!.prepare('DELETE FROM sima_push_subscriptions WHERE endpoint=? AND user_id=?').bind(input.endpoint,user.userId).run();
 else{const count=await env.DB!.prepare('SELECT COUNT(*) AS n FROM sima_push_subscriptions WHERE user_id=?').bind(user.userId).first<{n:number}>();if((count?.n||0)>=10)return Response.json({error:'Ten devices are already registered'},{status:400});await env.DB!.prepare('INSERT INTO sima_push_subscriptions(endpoint,user_id,workspace_id,created_at) VALUES(?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET workspace_id=excluded.workspace_id WHERE user_id=excluded.user_id').bind(input.endpoint,user.userId,access.key,new Date().toISOString()).run();}
 return Response.json({ok:true});}catch{return Response.json({error:'Unable to update notifications'},{status:400})}
}
