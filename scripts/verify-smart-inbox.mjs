import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {decryptSecret,encryptSecret,mailboxSettings,randomCode,verifyMetaSignature} from '../lib/inbox/core.ts';
import {exchangeMailboxToken,readMailboxPage,revokeGmail} from '../lib/inbox/mailbox-provider.ts';
import {parseWhatsAppPayload,verifyWhatsAppNumber} from '../lib/inbox/whatsapp.ts';

const now=Date.parse('2026-12-13T12:00:00Z');
const settings=mailboxSettings.parse({senders:'studio.example',days:14,retention:30});
const key=randomCode(),token='simulated-refresh-token',scope='mailbox:sandbox:gmail';
const encrypted=await encryptSecret(key,token,scope);
assert.notEqual(encrypted.ciphertext,token);
assert.equal(await decryptSecret(key,encrypted.ciphertext,encrypted.iv,scope),token);
await assert.rejects(decryptSecret(key,encrypted.ciphertext,encrypted.iv,'mailbox:other:gmail'));

const json=value=>Response.json(value);
const gmailCalls=[];
const gmail=async(input,init)=>{
  const url=new URL(input);gmailCalls.push(url);
  assert.equal(init.headers.Authorization,'Bearer test-gmail');
  if(url.pathname.endsWith('/profile'))return json({historyId:'g100'});
  if(url.pathname.endsWith('/history')){
    assert.equal(url.searchParams.get('startHistoryId'),'g100');
    return json({historyId:'g105',history:[{messagesAdded:[{message:{id:'added'}}],messagesDeleted:[{message:{id:'removed'}}]}]});
  }
  if(url.pathname.endsWith('/messages')){
    assert.equal(url.searchParams.get('labelIds'),'INBOX');
    assert.match(url.searchParams.get('q'),/-category:promotions/);
    return json({messages:[{id:'first'},{id:'social'},{id:'unwanted'}]});
  }
  const id=url.pathname.split('/').at(-1);
  if(id==='removed')return new Response(null,{status:404});
  return json({id,threadId:id,labelIds:id==='social'?['INBOX','CATEGORY_SOCIAL']:['INBOX'],internalDate:String(now-60_000),
    snippet:'Please quote R 2 500.',payload:{headers:[{name:'From',value:id==='unwanted'?'Sender <other@else.example>':'Client <client@studio.example>'},
    {name:'Subject',value:'Quote request'}],parts:[{filename:'brief.pdf'}]}});
};
const first=await readMailboxPage('gmail','test-gmail','',settings,now,'owner@studio.example',gmail);
assert.deepEqual(first.messages.map(item=>item.providerId),['first']);
assert.deepEqual(first.messages[0].attachments,['brief.pdf']);
assert.deepEqual(first.removed.sort(),['social','unwanted']);
assert.deepEqual(JSON.parse(first.cursor),{mode:'history',base:'g100'});
const incremental=await readMailboxPage('gmail','test-gmail',first.cursor,settings,now,'owner@studio.example',gmail);
assert.deepEqual(incremental.messages.map(item=>item.providerId),['added']);
assert.deepEqual(incremental.removed,['removed']);
assert.equal(JSON.parse(incremental.cursor).base,'g105');
const expired=await readMailboxPage('gmail','test-gmail',first.cursor,settings,now,'owner@studio.example',async (input,init)=>
  new URL(input).pathname.endsWith('/history')?new Response(null,{status:404}):gmail(input,init));
assert.equal(expired.messages[0].providerId,'first');

const nextLink='https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages/delta?$skiptoken=first';
const deltaLink="https://graph.microsoft.com/v1.0/me/mailFolders('AQMkADNkNAAAA=')/messages/delta?$deltatoken=next";
const graph=async(input,init)=>{
  const url=new URL(input);
  assert.equal(init.headers.Authorization,'Bearer test-outlook');
  assert.match(init.headers.Prefer,/ImmutableId/);
  if(url.searchParams.has('$skiptoken'))return json({value:[{id:'same','@removed':{reason:'deleted'}}],'@odata.deltaLink':deltaLink});
  if(url.pathname.endsWith('/attachments'))return json({value:[{name:'menu.pdf'}]});
  assert.ok(url.searchParams.get('$filter').startsWith('receivedDateTime ge '));
  return json({value:[{id:'same',subject:'Supplier invoice',bodyPreview:'R 1 200',receivedDateTime:new Date(now-1000).toISOString(),
    from:{emailAddress:{address:'client@studio.example'}},hasAttachments:true,webLink:'https://outlook.office.com/mail/message/id'}],'@odata.nextLink':nextLink});
};
const graphPage=await readMailboxPage('outlook','test-outlook','',settings,now,'owner@studio.example',graph);
assert.equal(graphPage.cursor,nextLink);
assert.equal(graphPage.messages[0].providerId,'same');
assert.deepEqual(graphPage.messages[0].attachments,['menu.pdf']);
const graphNext=await readMailboxPage('outlook','test-outlook',graphPage.cursor,settings,now,'owner@studio.example',graph);
assert.equal(graphNext.cursor,deltaLink);
assert.deepEqual(graphNext.removed,['same']);
await assert.rejects(readMailboxPage('outlook','test-outlook','https://example.com/token',settings,now,'owner@studio.example',graph));
const creds={clientId:'configured-client',clientSecret:'temporary-test-secret'};
const grant=await exchangeMailboxToken('gmail',creds,{grant_type:'authorization_code',code:'provider-code',code_verifier:'pkce-verifier'},async(input,init)=>{
  assert.equal(new URL(input).origin,'https://oauth2.googleapis.com');
  assert.equal(init.body.get('code_verifier'),'pkce-verifier');
  assert.equal(init.redirect,'error');
  return json({access_token:'mock-access',refresh_token:'mock-refresh'});
});
assert.equal(grant.refresh_token,'mock-refresh');
await revokeGmail('mock-refresh',async(input,init)=>{assert.equal(init.body.get('token'),'mock-refresh');return new Response(null,{status:200});});

const notification={object:'whatsapp_business_account',entry:[{id:'12345678',changes:[{field:'messages',value:{
  metadata:{phone_number_id:'87654321'},messages:[{id:'wamid.test',timestamp:String(Math.floor(now/1000)),from:'27821234567',type:'text',text:{body:'STOP'}}],
}}]}]};
const bytes=new TextEncoder().encode(JSON.stringify(notification));
const signature='sha256='+createHmac('sha256','test-meta-secret').update(bytes).digest('hex');
assert.equal(await verifyMetaSignature('test-meta-secret',signature,bytes),true);
assert.equal(await verifyMetaSignature('another-secret',signature,bytes),false);
const items=parseWhatsAppPayload(notification,now);
assert.equal(items[0].preference,false);
assert.equal(items[0].wabaId,'12345678');
assert.equal(items[0].message.sender,'+27821234567');
assert.equal(items[0].message.providerId,'wamid.test');
assert.equal(parseWhatsAppPayload(notification,now+31*86_400_000).length,0);
assert.equal(await verifyWhatsAppNumber({phoneNumberId:'87654321',wabaId:'12345678',token:'test-whatsapp-token'},'v23.0',async()=>json({data:[{id:'87654321',display_phone_number:'+27 82 123 4567'}]})),'+27 82 123 4567');

const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0019_smart_inbox.sql','utf8'));
db.prepare("INSERT INTO inbound_messages(id, workspace_id, source, connection_id, provider_message_id, received_at, expires_at) VALUES(?,?,'whatsapp','connection',?,?,?) ON CONFLICT DO NOTHING")
  .run('id-a','workspace-a','wamid.test',now,now+1000);
db.prepare("INSERT INTO inbound_messages(id, workspace_id, source, connection_id, provider_message_id, received_at, expires_at) VALUES(?,?,'whatsapp','connection',?,?,?) ON CONFLICT DO NOTHING")
  .run('id-b','workspace-a','wamid.test',now,now+1000);
assert.equal(db.prepare('SELECT count(*) AS n FROM inbound_messages').get().n,1);
console.log('PASS: Smart Inbox provider cursors, scope filtering, encrypted tokens, signed WhatsApp events and inbox deduplication.');
