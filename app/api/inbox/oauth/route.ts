import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {resolveWorkspace} from '../../../../lib/workspace-access';
import {encryptSecret,mailboxProvider,sha256} from '../../../../lib/inbox/core';
import {exchangeMailboxToken,mailboxAccount,mailboxEndpoints} from '../../../../lib/inbox/mailbox-provider';
import {audit,clearInboxExcerpts,mailboxCredentials,mailboxScope} from '../../../../lib/inbox/store';

const selection=z.object({
  selection:z.string().max(200),
  settings:z.object({folder:z.string(),senders:z.array(z.string()),days:z.number(),retention:z.number()}),
});
export async function GET(request:Request){
  const url=new URL(request.url),state=url.searchParams.get('state')||'',code=url.searchParams.get('code')||'';
  const back=new URL('/business?view=inbox',url);
  const finish=(result:string)=>{
    back.searchParams.set('connection',result);
    return new Response(null,{status:303,headers:{Location:back.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
  };
  if(!/^[a-z\d_-]{43}$/i.test(state)||code.length>4000)return finish('invalid');
  const db=env.DB,user=await getChatGPTUser();
  if(!db||!user)return finish('sign-in');
  try{
    const hash=await sha256(state);
    const attempt=await db.prepare(`DELETE FROM mailbox_oauth_attempts WHERE state_hash=? AND actor_id=? AND expires_at>?
      RETURNING workspace_id,selection,provider,verifier`).bind(hash,user.userId,Date.now()).first<{workspace_id:string;selection:string;provider:string;verifier:string}>();
    if(!attempt)return finish('expired');
    const saved=selection.parse(JSON.parse(attempt.selection));
    if(saved.selection)back.searchParams.set('workspace',saved.selection);
    if(!code||url.searchParams.has('error'))return finish('declined');
    const access=await resolveWorkspace(new Request(back),user);
    if(access.demo||access.role!=='owner'||access.key!==attempt.workspace_id)return finish('invalid');
    const provider=mailboxProvider.parse(attempt.provider),credentials=mailboxCredentials(provider);
    if(!credentials)return finish('setup');
    const grant=await exchangeMailboxToken(provider,credentials,{
      grant_type:'authorization_code',code,code_verifier:attempt.verifier,redirect_uri:new URL('/api/inbox/oauth',url).href,
    });
    if(!grant.refresh_token)return finish('offline-access');
    const email=await mailboxAccount(provider,grant.access_token);
    const encrypted=await encryptSecret(env.INBOX_ENCRYPTION_KEY!,grant.refresh_token,mailboxScope(access.key,provider));
    const id=crypto.randomUUID();
    await db.batch([
      clearInboxExcerpts(db,access.key,provider),
      db.prepare('DELETE FROM inbound_messages WHERE workspace_id=? AND source=?').bind(access.key,provider),
      db.prepare(`INSERT INTO mailbox_connections(id,workspace_id,provider,account_email,scopes,token_ciphertext,token_iv,settings)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id,provider) DO UPDATE SET
        id=excluded.id,account_email=excluded.account_email,scopes=excluded.scopes,token_ciphertext=excluded.token_ciphertext,token_iv=excluded.token_iv,
        settings=excluded.settings,status='connected',history_cursor='',last_synced_at=NULL,next_sync_at=0,last_error='',lease_id=NULL`)
        .bind(id,access.key,provider,email,grant.scope||mailboxEndpoints[provider].scopes,encrypted.ciphertext,encrypted.iv,JSON.stringify(saved.settings)),
      audit(db,access.key,user.userId,'mailbox-connected',provider),
    ]);
    return finish('connected');
  }catch{return finish('failed');}
}
