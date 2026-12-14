import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {readBoundedJson,isSameOrigin} from '../../../lib/request-security';
import {mailboxProvider,mailboxSettings,randomCode,sha256,encryptSecret} from '../../../lib/inbox/core';
import {mailboxEndpoints} from '../../../lib/inbox/mailbox-provider';
import {audit,clearInboxExcerpts,disconnectMailbox,getMailbox,mailboxCredentials,syncMailbox,validIntegrationKey} from '../../../lib/inbox/store';
import {verifyWhatsAppNumber,whatsappSetup} from '../../../lib/inbox/whatsapp';
import {extract} from '../../../lib/intake/message';

const respond=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const body=z.discriminatedUnion('action',[
  z.object({action:z.literal('connect-mailbox'),provider:mailboxProvider,settings:mailboxSettings,consent:z.literal(true)}),
  z.object({action:z.literal('disconnect-mailbox'),provider:mailboxProvider}),
  z.object({action:z.literal('sync'),provider:mailboxProvider}),
  z.object({action:z.literal('configure-whatsapp'),connection:whatsappSetup,consent:z.literal(true)}),
  z.object({action:z.literal('disconnect-whatsapp')}),
  z.object({action:z.literal('ignore'),id:z.string().uuid()}),
  z.object({action:z.literal('delete'),id:z.string().uuid()}),
]);
const metaReady=()=>Boolean(validIntegrationKey()&&env.WHATSAPP_APP_SECRET&&env.WHATSAPP_VERIFY_TOKEN);

export async function GET(request:Request){
  const user=await getChatGPTUser();
  if(!user)return respond({error:'Sign in to open the inbox.'},401);
  const db=env.DB;
  if(!db)return respond({error:'Inbox storage is unavailable.'},503);
  try{
    const access=await resolveWorkspace(request,user);
    if(access.demo||!['owner','editor'].includes(access.role))return respond({error:'Open an editable business workspace.'},403);
    const offset=z.coerce.number().int().min(0).max(10_000).catch(0).parse(new URL(request.url).searchParams.get('offset'));
    const [accounts,whatsapp,rows,drafts]=await Promise.all([
      db.prepare('SELECT provider,account_email,status,last_synced_at,next_sync_at,last_error FROM mailbox_connections WHERE workspace_id=?')
        .bind(access.key).all(),
      db.prepare('SELECT display_phone,status,last_received_at FROM whatsapp_connections WHERE workspace_id=?').bind(access.key).first(),
      db.prepare(`SELECT id,source,sender,subject,extracted_text,attachment_names,received_at,source_url,status,media_ref<>''
      AS has_media FROM inbound_messages WHERE workspace_id=? AND expires_at>? AND status<>'ignored'
      ORDER BY received_at DESC,id DESC LIMIT 31 OFFSET ?`).bind(access.key,Date.now(),offset).all<{
        id:string;source:string;sender:string;subject:string;extracted_text:string;attachment_names:string;received_at:number;source_url:string;status:string;has_media:number;
      }>(),
      db.prepare(`SELECT id,created_at,status,substr(source_text,1,160) AS excerpt FROM intake_proposals
        WHERE workspace_id=? AND source_text<>'' AND expires_at>? AND source_text NOT LIKE 'Inbox source:%'
        ORDER BY created_at DESC LIMIT 15`).bind(access.key,Date.now()).all(),
    ]);
    return respond({
      canManage:access.role==='owner',ready:{gmail:!!mailboxCredentials('gmail'),outlook:!!mailboxCredentials('outlook'),whatsapp:metaReady()},
      accounts:accounts.results,whatsapp,more:rows.results.length>30,drafts:drafts.results,
      messages:rows.results.slice(0,30).map(({extracted_text,attachment_names,...item})=>({
        ...item,excerpt:extracted_text,attachments:JSON.parse(attachment_names),intent:extract(item.subject+'\n'+extracted_text,{today:new Date(item.received_at).toISOString().slice(0,10),owner:''}).intent,
      })),
    });
  }catch{return respond({error:'The inbox could not be loaded. Check workspace access and retry.'},503);}
}
export async function POST(request:Request){
  if(!isSameOrigin(request))return respond({error:'Open the inbox in this workspace.'},403);
  const user=await getChatGPTUser();
  if(!user)return respond({error:'Sign in first.'},401);
  const db=env.DB;
  if(!db)return respond({error:'Inbox storage is unavailable.'},503);
  try{
    const input=body.parse(await readBoundedJson(request,12_000));
    const access=await resolveWorkspace(request,user);
    const workspace=access.key,now=Date.now();
    if(access.demo||!['owner','editor'].includes(access.role))return respond({error:'Open an editable business workspace.'},403);
    if(input.action==='ignore'||input.action==='delete'){
      const message=await db.prepare('SELECT sender,source FROM inbound_messages WHERE id=? AND workspace_id=?').bind(input.id,workspace).first<{sender:string;source:string}>();
      if(!message)return respond({error:'Message unavailable.'},404);
      const statements=[audit(db,workspace,user.userId,'inbox-'+input.action,input.id,now)];
      if(input.action==='ignore'){
        if(message.sender)statements.push(db.prepare('INSERT INTO inbox_sender_feedback VALUES(?,?,?,?) ON CONFLICT DO NOTHING')
          .bind(workspace,message.source,message.sender,now));
        statements.push(db.prepare('UPDATE inbound_messages SET status=? WHERE workspace_id=? AND id=?').bind('ignored',workspace,input.id));
      }else{
        statements.push(db.prepare('DELETE FROM inbound_messages WHERE workspace_id=? AND id=?').bind(workspace,input.id));
        statements.push(db.prepare("UPDATE intake_proposals SET source_text='' WHERE workspace_id=? AND source_text LIKE ?")
          .bind(workspace,'Inbox source: '+input.id+'\n%'));
      }
      await db.batch(statements);
      return respond({ok:true});
    }
    if(access.role!=='owner')return respond({error:'Only the workspace owner can manage connections.'},403);
    if(input.action==='connect-mailbox'){
      const credentials=mailboxCredentials(input.provider);
      if(!credentials)return respond({error:'Mailbox setup is needed before connecting.'},503);
      const pending=await db.prepare('SELECT count(*) AS n FROM mailbox_oauth_attempts WHERE workspace_id=? AND expires_at>?')
        .bind(workspace,now).first<{n:number}>();
      if((pending?.n||0)>=5)return respond({error:'Too many pending connection attempts. Try again in ten minutes.'},429);
      const state=randomCode(),verifier=randomCode(),callback=new URL('/api/inbox/oauth',request.url);
      const config=mailboxEndpoints[input.provider];
      const redirect=new URL(config.authorize);
      redirect.search=new URLSearchParams({
        client_id:credentials.clientId,redirect_uri:callback.href,response_type:'code',scope:config.scopes,
        state,code_challenge:await sha256(verifier),code_challenge_method:'S256',
        ...(input.provider==='gmail'?{access_type:'offline',prompt:'consent'}:{response_mode:'query',prompt:'select_account'}),
      }).toString();
      await db.prepare('INSERT INTO mailbox_oauth_attempts VALUES(?,?,?,?,?,?,?)').bind(await sha256(state),workspace,user.userId,
        JSON.stringify({settings:input.settings,selection:new URL(request.url).searchParams.get('workspace')||''}),input.provider,verifier,now+600_000).run();
      return respond({url:redirect.href});
    }
    if(input.action==='disconnect-mailbox'||input.action==='sync'){
      const existing=await getMailbox(db,workspace,input.provider);
      if(!existing)return respond({error:'This inbox is disconnected.'},404);
      if(input.action==='disconnect-mailbox')return respond({ok:true,revoked:await disconnectMailbox(db,existing,user.userId)});
      if(existing.status!=='connected')return respond({error:'Reconnect this mailbox before syncing.'},409);
      if(existing.next_sync_at>now&&existing.lease_id)return respond({error:'A sync is already running. Refresh in a moment.'},409);
      if(existing.next_sync_at>now+540_000)return respond({error:'This mailbox synced recently. Try again in a minute.'},429);
      await db.prepare('UPDATE mailbox_connections SET next_sync_at=? WHERE workspace_id=? AND id=? AND (lease_id IS NULL OR next_sync_at<=?)')
        .bind(now,workspace,existing.id,now).run();
      await syncMailbox(db,existing,now);
      return respond({ok:true});
    }
    if(input.action==='configure-whatsapp'){
      if(!metaReady())return respond({error:'WhatsApp setup is needed before connecting.'},503);
      const used=await db.prepare('SELECT workspace_id FROM whatsapp_connections WHERE phone_number_id=?')
        .bind(input.connection.phoneNumberId).first<{workspace_id:string}>();
      if(used&&used.workspace_id!==workspace)return respond({error:'That WhatsApp number belongs to another workspace.'},409);
      let displayPhone;
      try{displayPhone=await verifyWhatsAppNumber(input.connection,env.WHATSAPP_GRAPH_VERSION);}
      catch{return respond({error:'Meta could not verify that phone number and Business Account with this token.'},400);}
      const id=crypto.randomUUID();
      const encrypted=await encryptSecret(env.INBOX_ENCRYPTION_KEY!,input.connection.token,'whatsapp:'+workspace+':'+input.connection.phoneNumberId);
      await db.batch([
        db.prepare(`DELETE FROM inbound_messages WHERE workspace_id=? AND source='whatsapp' AND EXISTS
          (SELECT 1 FROM whatsapp_connections WHERE workspace_id=? AND phone_number_id<>?)`).bind(workspace,workspace,input.connection.phoneNumberId),
        db.prepare(`INSERT INTO whatsapp_connections(workspace_id,phone_number_id,waba_id,token_ciphertext,token_iv,consent_code,display_phone)
          VALUES(?,?,?,?,?,?,?) ON CONFLICT(workspace_id) DO UPDATE SET
          phone_number_id=excluded.phone_number_id,waba_id=excluded.waba_id,token_ciphertext=excluded.token_ciphertext,token_iv=excluded.token_iv,
          consent_code=CASE WHEN whatsapp_connections.phone_number_id=excluded.phone_number_id THEN whatsapp_connections.consent_code ELSE excluded.consent_code END,
          last_received_at=CASE WHEN whatsapp_connections.phone_number_id=excluded.phone_number_id THEN whatsapp_connections.last_received_at ELSE NULL END,
          display_phone=excluded.display_phone,status='connected'`).bind(
          workspace,input.connection.phoneNumberId,input.connection.wabaId,encrypted.ciphertext,encrypted.iv,id,displayPhone),
        audit(db,workspace,user.userId,'whatsapp-connected',input.connection.phoneNumberId,now),
      ]);
      return respond({ok:true});
    }
    await db.batch([
      clearInboxExcerpts(db,workspace,'whatsapp'),
      db.prepare('DELETE FROM whatsapp_connections WHERE workspace_id=?').bind(workspace),
      db.prepare("DELETE FROM inbound_messages WHERE workspace_id=? AND source='whatsapp'").bind(workspace),
      db.prepare('DELETE FROM whatsapp_sender_preferences WHERE workspace_id=?').bind(workspace),
      audit(db,workspace,user.userId,'whatsapp-disconnected','whatsapp',now),
    ]);
    return respond({ok:true});
  }catch(error){
    if(error instanceof z.ZodError)return respond({error:'Check the inbox settings and try again.'},400);
    return respond({error:'The inbox change could not be saved.'},503);
  }
}
