import {env} from 'cloudflare:workers';
import {readBoundedBytes} from '../../../../lib/request-security';
import {sha256,verifyMetaSignature} from '../../../../lib/inbox/core';
import {inboundStatement} from '../../../../lib/inbox/store';
import {parseWhatsAppPayload} from '../../../../lib/inbox/whatsapp';

export async function GET(request:Request) {
  const params=new URL(request.url).searchParams;
  const expected=env.WHATSAPP_VERIFY_TOKEN;
  const verify=params.get('hub.verify_token');
  const challenge=params.get('hub.challenge');
  if(!expected||!verify||verify.length>200||params.get('hub.mode')!=='subscribe'||!challenge||!/^\d{1,32}$/.test(challenge))return new Response('Forbidden',{status:403});
  if(await sha256(expected)!==await sha256(verify))return new Response('Forbidden',{status:403});
  return new Response(challenge,{headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});
}
export async function POST(request:Request) {
  const secret=env.WHATSAPP_APP_SECRET,db=env.DB;
  if(!secret||!db)return new Response('Webhook unavailable',{status:503});
  let raw:Uint8Array<ArrayBuffer>;
  try{raw=await readBoundedBytes(request,280_000);}
  catch{return new Response('Invalid payload',{status:413});}
  if(!await verifyMetaSignature(secret,request.headers.get('X-Hub-Signature-256')||'',raw))return new Response('Forbidden',{status:403});
  const now=Date.now();
  let items;
  try{items=parseWhatsAppPayload(JSON.parse(new TextDecoder().decode(raw)),now);}
  catch{return new Response('Invalid notification',{status:400});}
  if(items.length>100)return new Response('Too many messages',{status:413});
  try{
    const destinations=await Promise.all(Array.from(new Set(items.map(item=>item.phoneNumberId)),async id=>{
      const row=await db.prepare('SELECT workspace_id,waba_id,consent_code FROM whatsapp_connections WHERE phone_number_id=? AND status=?')
        .bind(id,'connected').first<{workspace_id:string;waba_id:string;consent_code:string}>();
      return [id,row] as const;
    }));
    const byId=new Map(destinations);
    const statements:D1PreparedStatement[]=[];
    for(const item of items){
      const destination=byId.get(item.phoneNumberId);
      if(!destination||item.wabaId!==destination.waba_id)continue;
      const workspace=destination.workspace_id;
      statements.push(inboundStatement(db,workspace,destination.consent_code,item.message,30));
      statements.push(db.prepare('UPDATE whatsapp_connections SET last_received_at=max(coalesce(last_received_at,0),?) WHERE workspace_id=? AND phone_number_id=? AND consent_code=?')
        .bind(item.message.at,workspace,item.phoneNumberId,destination.consent_code));
      if(item.preference!==null)statements.push(db.prepare(`INSERT INTO whatsapp_sender_preferences(workspace_id,phone,opted_in,updated_at)
        SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM whatsapp_connections WHERE workspace_id=? AND consent_code=? AND status='connected')
        ON CONFLICT(workspace_id,phone) DO UPDATE SET opted_in=excluded.opted_in,updated_at=excluded.updated_at
        WHERE excluded.updated_at>=whatsapp_sender_preferences.updated_at`)
        .bind(workspace,item.message.sender,item.preference?1:0,item.message.at,workspace,destination.consent_code));
    }
    for(let index=0;index<statements.length;index+=50)await db.batch(statements.slice(index,index+50));
    return new Response('OK');
  }catch{
    return new Response('Retry delivery',{status:503});
  }
}
