import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {cleanExcerpt,DAY,decryptSecret,encryptSecret,type Inbound,type InboxSource,type MailboxProvider} from './core';
import {exchangeMailboxToken,ProviderFailure,readMailboxPage,revokeGmail} from './mailbox-provider';

const storedSelection=z.object({
  folder:z.string(),senders:z.array(z.string()),days:z.number(),retention:z.number(),
});
export type Connection={
  id:string; workspace_id:string; provider:MailboxProvider; account_email:string; scopes:string;
  token_ciphertext:string; token_iv:string; settings:string; status:string; history_cursor:string;
  next_sync_at:number; lease_id:string|null;
};
const mailboxColumns='id,workspace_id,provider,account_email,scopes,token_ciphertext,token_iv,settings,status,history_cursor,next_sync_at,lease_id';

export function mailboxCredentials(provider:MailboxProvider) {
  const clientId=provider==='gmail'?env.INBOX_GOOGLE_CLIENT_ID:env.INBOX_MICROSOFT_CLIENT_ID;
  const clientSecret=provider==='gmail'?env.INBOX_GOOGLE_CLIENT_SECRET:env.INBOX_MICROSOFT_CLIENT_SECRET;
  return validIntegrationKey()&&clientId&&clientSecret?{clientId,clientSecret}:null;
}
export function validIntegrationKey(){
  return !!env.INBOX_ENCRYPTION_KEY&&/^[A-Za-z0-9_-]{43}$/.test(env.INBOX_ENCRYPTION_KEY);
}
export function audit(db:D1Database,workspace:string,actor:string,action:string,id:string,at=Date.now()) {
  return db.prepare('INSERT INTO audit_log (id,workspace_id,actor_id,action,object_ref,occurred_at) VALUES(?,?,?,?,?,?)')
    .bind(crypto.randomUUID(),workspace,actor,action,id,at);
}
export function inboundStatement(db:D1Database,workspace:string,connection:string,message:Inbound,retention:number) {
  const sender=message.sender.slice(0,256).toLowerCase();
  const source='whatsapp';
  return db.prepare(`INSERT INTO inbound_messages(id,workspace_id,source,connection_id,provider_message_id,thread_key,sender,subject,
    extracted_text,attachment_names,media_ref,source_url,received_at,expires_at,status)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new' WHERE EXISTS
    (SELECT 1 FROM whatsapp_connections WHERE workspace_id=? AND consent_code=? AND status='connected') AND NOT EXISTS
    (SELECT 1 FROM inbox_sender_feedback WHERE workspace_id=? AND source=? AND sender=?)
    ON CONFLICT(workspace_id,source,connection_id,provider_message_id) DO NOTHING`).bind(
    crypto.randomUUID(),workspace,source,connection,message.providerId,message.thread,sender,message.subject.slice(0,240),
    cleanExcerpt(message.text),JSON.stringify(message.attachments.slice(0,20).map(name=>name.slice(0,200))),message.media||'',
    message.url.slice(0,1800),message.at,message.at+retention*DAY,workspace,connection,workspace,source,sender,
  );
}
export function getMailbox(db:D1Database,workspace:string,provider:MailboxProvider) {
  return db.prepare('SELECT '+mailboxColumns+' FROM mailbox_connections WHERE workspace_id=? AND provider=?')
    .bind(workspace,provider).first<Connection>();
}
export const mailboxScope=(workspace:string,provider:MailboxProvider)=>'mailbox:'+workspace+':'+provider;
export function clearInboxExcerpts(db:D1Database,workspace:string,provider:InboxSource) {
  return db.prepare(`UPDATE intake_proposals SET source_text=''
    WHERE workspace_id=? AND source_text LIKE 'Inbox source:%' AND substr(source_text,15,36) IN
    (SELECT id FROM inbound_messages WHERE workspace_id=? AND source=?)`).bind(workspace,workspace,provider);
}
export async function disconnectMailbox(db:D1Database,connection:Connection,actor:string) {
  // Removing local credentials must still work when a token was revoked or expired.
  let revoked=false;
  if(connection.provider==='gmail'&&validIntegrationKey()){
    try{
      const token=await decryptSecret(env.INBOX_ENCRYPTION_KEY!,connection.token_ciphertext,connection.token_iv,mailboxScope(connection.workspace_id,connection.provider));
      await revokeGmail(token);revoked=true;
    }catch{/* The owner can revoke this grant in their Google account. */}
  }
  await db.batch([
    db.prepare('DELETE FROM mailbox_connections WHERE workspace_id=? AND id=?').bind(connection.workspace_id,connection.id),
    clearInboxExcerpts(db,connection.workspace_id,connection.provider),
    db.prepare('DELETE FROM inbound_messages WHERE workspace_id=? AND source=? AND connection_id=?').bind(connection.workspace_id,connection.provider,connection.id),
    audit(db,connection.workspace_id,actor,'mailbox-disconnected',connection.provider),
  ]);
  return revoked;
}
export async function syncMailbox(db:D1Database,connection:Connection,now=Date.now()) {
  const credentials=mailboxCredentials(connection.provider);
  if(!credentials)return;
  const lease=crypto.randomUUID();
  const claimed=await db.prepare(`UPDATE mailbox_connections SET lease_id=?,next_sync_at=?
    WHERE id=? AND workspace_id=? AND status='connected' AND next_sync_at<=?`)
    .bind(lease,now+180_000,connection.id,connection.workspace_id,now).run();
  if(!claimed.meta.changes)return;
  const scope=mailboxScope(connection.workspace_id,connection.provider);
  try{
    const refresh=await decryptSecret(env.INBOX_ENCRYPTION_KEY!,connection.token_ciphertext,connection.token_iv,scope);
    let grant;
    try{
      grant=await exchangeMailboxToken(connection.provider,credentials,{grant_type:'refresh_token',refresh_token:refresh});
    }catch(error){
      if(error instanceof ProviderFailure&&[400,401,403].includes(error.status)){
        await updateFailure('reconnect','Reconnect this mailbox to renew access.');
        return;
      }
      throw error;
    }
    // Persist a rotated token first, so a later data failure cannot lose the grant.
    if(grant.refresh_token&&grant.refresh_token!==refresh){
      const encrypted=await encryptSecret(env.INBOX_ENCRYPTION_KEY!,grant.refresh_token,scope);
      await db.prepare('UPDATE mailbox_connections SET token_ciphertext=?,token_iv=? WHERE workspace_id=? AND id=? AND lease_id=?')
        .bind(encrypted.ciphertext,encrypted.iv,connection.workspace_id,connection.id,lease).run();
    }
    const settings=storedSelection.parse(JSON.parse(connection.settings));
    const page=await readMailboxPage(connection.provider,grant.access_token,connection.history_cursor,settings,now,connection.account_email);
    // Place the cursor update and writes in one transaction. The guarded insert
    // prevents an in-flight sync from recreating data after Disconnect.
    const writes:D1PreparedStatement[]=page.messages.filter(item=>item.at+settings.retention*DAY>now).map(item=>
      db.prepare(`INSERT INTO inbound_messages(id,workspace_id,source,connection_id,provider_message_id,thread_key,sender,subject,
      extracted_text,attachment_names,source_url,received_at,expires_at,status)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,'new' WHERE EXISTS (SELECT 1 FROM mailbox_connections WHERE id=? AND workspace_id=? AND lease_id=?)
      AND NOT EXISTS (SELECT 1 FROM inbox_sender_feedback WHERE workspace_id=? AND source=? AND sender=?)
      ON CONFLICT(workspace_id,source,connection_id,provider_message_id) DO NOTHING`).bind(
        crypto.randomUUID(),connection.workspace_id,connection.provider,connection.id,item.providerId,item.thread,item.sender.slice(0,256),item.subject.slice(0,240),
        cleanExcerpt(item.text),JSON.stringify(item.attachments.slice(0,20).map(name=>name.slice(0,200))),item.url.slice(0,1800),item.at,
        item.at+settings.retention*DAY,connection.id,connection.workspace_id,lease,connection.workspace_id,connection.provider,item.sender.slice(0,256),
      ));
    for(let index=0;index<page.removed.length;index+=70){
      const ids=page.removed.slice(index,index+70);
      writes.push(db.prepare('DELETE FROM inbound_messages WHERE workspace_id=? AND source=? AND connection_id=? AND provider_message_id IN ('+ids.map(()=>'?').join(',')+')')
        .bind(connection.workspace_id,connection.provider,connection.id,...ids));
    }
    await db.batch([...writes,db.prepare(`UPDATE mailbox_connections SET history_cursor=?,last_synced_at=?,next_sync_at=?,lease_id=NULL,last_error=''
      WHERE workspace_id=? AND id=? AND lease_id=?`)
      .bind(page.cursor,now,now+(page.more?45_000:600_000),connection.workspace_id,connection.id,lease)]);
  }catch{
    await updateFailure('connected','Sync paused after a provider error. SIMA will retry.');
  }
  async function updateFailure(status:string,message:string){
    await db.prepare('UPDATE mailbox_connections SET status=?,last_error=?,next_sync_at=?,lease_id=NULL WHERE workspace_id=? AND id=? AND lease_id=?')
      .bind(status,message,now+600_000,connection.workspace_id,connection.id,lease).run();
  }
}
export async function runInboxSchedule() {
  const db=env.DB;
  if(!db)return;
  const now=Date.now();
  await db.batch([
    db.prepare('DELETE FROM inbound_messages WHERE expires_at<=?').bind(now),
    db.prepare('DELETE FROM mailbox_oauth_attempts WHERE expires_at<=?').bind(now),
  ]);
  if(!validIntegrationKey())return;
  const due=await db.prepare('SELECT '+mailboxColumns+' FROM mailbox_connections WHERE status=? AND next_sync_at<=? ORDER BY next_sync_at LIMIT 2')
    .bind('connected',now).all<Connection>();
  for(const row of due.results)await syncMailbox(db,row,now);
}
