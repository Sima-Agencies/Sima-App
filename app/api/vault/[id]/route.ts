import {env} from 'cloudflare:workers';
import {eq,and} from 'drizzle-orm';
import {getDb} from '../../../../db';
import {privateFiles} from '../../../../db/schema';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {resolveWorkspace} from '../../../../lib/workspace-access';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){const u=await getChatGPTUser();if(!u)return new Response('Sign in required.',{status:401});try{const a=await resolveWorkspace(request,u);if(a.role==='sima')return new Response('Private business file.',{status:403});const {id}=await params,[file]=await getDb().select().from(privateFiles).where(and(eq(privateFiles.id,id),eq(privateFiles.workspaceId,a.key))).limit(1);if(!file||!env.BUCKET)return new Response('File unavailable.',{status:404});const object=await env.BUCKET.get('vault/'+id);if(!object)return new Response('File unavailable.',{status:404});return new Response(object.body,{headers:{'Content-Type':file.mime,'Content-Disposition':`attachment; filename="${file.name.replace(/[^a-zA-Z0-9 ._-]/g,'_')}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});}catch{return new Response('File access denied.',{status:403});}}
