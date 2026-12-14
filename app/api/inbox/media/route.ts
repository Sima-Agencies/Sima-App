import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {resolveWorkspace} from '../../../../lib/workspace-access';
import {decryptSecret} from '../../../../lib/inbox/core';
import {metaApi} from '../../../../lib/inbox/whatsapp';
import {audit,validIntegrationKey} from '../../../../lib/inbox/store';
import {readBoundedBytes} from '../../../../lib/request-security';

const types=new Set(['audio/ogg','audio/mpeg','audio/mp4','audio/aac','audio/amr','audio/wav','audio/webm']);
const metadata=z.object({url:z.string().url(),mime_type:z.string(),file_size:z.coerce.number().int().max(3_000_000).optional()});
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(request:Request){
  const user=await getChatGPTUser(),db=env.DB;
  const id=z.string().uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if(!id.success)return new Response(null,{status:400,headers:noStore});
  if(!user)return new Response(null,{status:401,headers:noStore});
  if(!db||!validIntegrationKey())return new Response(null,{status:503,headers:noStore});
  try{
    const access=await resolveWorkspace(request,user);
    if(access.demo||!['owner','editor'].includes(access.role))return new Response(null,{status:403,headers:noStore});
    const row=await db.prepare(`SELECT m.media_ref AS media,c.phone_number_id AS phone,c.token_ciphertext AS token,c.token_iv AS iv
      FROM inbound_messages m JOIN whatsapp_connections c ON c.workspace_id=m.workspace_id AND c.consent_code=m.connection_id
      WHERE m.id=? AND m.workspace_id=? AND m.source='whatsapp' AND m.subject='Voice note' AND m.expires_at>?
      AND m.status<>'ignored' AND c.status='connected'`).bind(id.data,access.key,Date.now()).first<{media:string;phone:string;token:string;iv:string}>();
    if(!row||!/^\d{6,30}$/.test(row.media))return new Response(null,{status:404,headers:noStore});
    const token=await decryptSecret(env.INBOX_ENCRYPTION_KEY!,row.token,row.iv,'whatsapp:'+access.key+':'+row.phone);
    const options={headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(12_000),redirect:'error' as const};
    const response=await fetch(metaApi(env.WHATSAPP_GRAPH_VERSION)+'/'+row.media+'?phone_number_id='+encodeURIComponent(row.phone),options);
    if(!response.ok)return new Response(null,{status:404,headers:noStore});
    const media=metadata.parse(await response.json()),url=new URL(media.url);
    const type=media.mime_type.split(';')[0].toLowerCase();
    if(url.protocol!=='https:'||!/^(lookaside\.fbsbx\.com|lookaside\.facebook\.com)$/.test(url.hostname)||url.username||url.password||url.port||!types.has(type))
      return new Response(null,{status:415,headers:noStore});
    const file=await fetch(url,options);
    if(!file.ok)return new Response(null,{status:404,headers:noStore});
    const bytes=await readBoundedBytes(file,3_000_000);
    await audit(db,access.key,user.userId,'whatsapp-voice-opened',id.data).run();
    return new Response(bytes,{headers:{...noStore,'Content-Type':type,'Content-Disposition':'inline'}});
  }catch{return new Response(null,{status:503,headers:noStore});}
}
