import assert from 'node:assert/strict';
import {createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';

const base=process.env.SIMA_TEST_ORIGIN||'http://127.0.0.1:5192';
assert.equal(new URL(base).hostname,'127.0.0.1','Use a disposable local database and local preview.');
const storage=join(process.env.SIMA_TEST_D1_STATE||'.wrangler/state','v3/d1/miniflare-D1DatabaseObject');
const fixtures=readdirSync(storage);
const file=fixtures.find(name=>/^[a-f\d]{64}\.sqlite$/.test(name));
assert.ok(file,'Prepare the local database before running this test.');
const db=new DatabaseSync(join(storage,file));
db.exec('PRAGMA busy_timeout=10000');
for(const name of ['0018_pasted_intake','0019_smart_inbox'])db.exec(readFileSync('drizzle/'+name+'.sql','utf8'));
const workspace='test-inbox:'+randomUUID(),other='test-inbox:'+randomUUID();
const session=randomBytes(32).toString('hex');
const digest=createHash('sha256').update(session).digest('hex');
const now=Date.now(),gmailId=randomUUID(),outlookId=randomUUID(),forbiddenId=randomUUID();
const connection=randomUUID(),phone='27612345678',business='1234509876';
const metaSecret=process.env.SIMA_TEST_META_SECRET;
const ownerHeaders={cookie:'__Host-sima_login='+session,origin:base,'Content-Type':'application/json'};
let browser;
function inboxMessage(id,workspaceId,source,subject,sender,excerpt){
  db.prepare(`INSERT INTO inbound_messages (id,workspace_id,source,connection_id,provider_message_id,sender,subject,extracted_text,received_at,expires_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id,workspaceId,source,connection,id,sender,subject,excerpt,now,now+86_400_000);
}
try{
  db.prepare('INSERT INTO sima_login_sessions VALUES (?,?,?,?,?)').run(digest,workspace,'test-inbox@example.test','Inbox Test',now+86_400_000);
  inboxMessage(gmailId,workspace,'gmail','Gmail quote request','client@example.test','Please quote for a brochure. Budget R 2 500.');
  inboxMessage(outlookId,workspace,'outlook','Outlook supplier invoice','supplier@example.test','Supplier invoice for R 1 200.');
  inboxMessage(forbiddenId,other,'gmail','Private other workspace','other@example.test','Confidential fixture.');
  if(metaSecret){
    db.prepare('INSERT INTO whatsapp_connections (workspace_id,phone_number_id,waba_id,token_ciphertext,token_iv,consent_code,display_phone) VALUES (?,?,?,?,?,?,?)')
      .run(workspace,phone,business,'fixture','fixture',connection,'+27 61 234 5678');
    const challenge=new URLSearchParams({'hub.mode':'subscribe','hub.verify_token':'local-test-whatsapp-verify','hub.challenge':'20361'});
    const verified=await fetch(base+'/api/whatsapp/webhook?'+challenge);
    assert.equal(verified.status,200);
    assert.equal(await verified.text(),'20361');
    const body=JSON.stringify({object:'whatsapp_business_account',entry:[{id:business,changes:[{field:'messages',value:{metadata:{phone_number_id:phone},
      messages:[{id:'wamid.'+randomUUID(),from:'27821234567',timestamp:String(Math.floor(now/1000)),type:'text',text:{body:'Please book a planning call next Friday.'}}]}}]}]});
    const post=signature=>fetch(base+'/api/whatsapp/webhook',{method:'POST',headers:{'Content-Type':'application/json','X-Hub-Signature-256':signature},body});
    assert.equal((await post('invalid')).status,403);
    const signature='sha256='+createHmac('sha256',metaSecret).update(body).digest('hex');
    assert.equal((await post(signature)).status,200);
    assert.equal((await post(signature)).status,200);
    assert.equal(db.prepare("SELECT count(*) AS n FROM inbound_messages WHERE workspace_id=? AND source='whatsapp'").get(workspace).n,1);
  }else{
    inboxMessage(randomUUID(),workspace,'whatsapp','WhatsApp message','+27821234567','Please book a planning call next Friday.');
  }
  const fetched=await fetch(base+'/api/inbox',{headers:ownerHeaders});
  assert.equal(fetched.status,200);
  assert.equal((await fetched.json()).messages.length,3);
  if(metaSecret){
    for(const [provider,host,scope] of [
      ['gmail','accounts.google.com','https://www.googleapis.com/auth/gmail.readonly'],
      ['outlook','login.microsoftonline.com','Mail.Read'],
    ]){
      const start=await fetch(base+'/api/inbox',{method:'POST',headers:ownerHeaders,
        body:JSON.stringify({action:'connect-mailbox',provider,settings:{senders:'example.test'},consent:true})});
      assert.equal(start.status,200);
      const authorize=new URL((await start.json()).url);
      assert.equal(authorize.hostname,host);
      assert.ok(authorize.searchParams.get('scope').split(' ').includes(scope));
      assert.equal(authorize.searchParams.get('code_challenge_method'),'S256');
      const denied=base+'/api/inbox/oauth?'+new URLSearchParams({error:'access_denied',state:authorize.searchParams.get('state')});
      const finish=()=>fetch(denied,{headers:ownerHeaders,redirect:'manual'});
      assert.equal(new URL((await finish()).headers.get('location')).searchParams.get('connection'),'declined');
      assert.equal(new URL((await finish()).headers.get('location')).searchParams.get('connection'),'expired');
    }
  }
  const scoped=await fetch(base+'/api/smart-intake',{method:'POST',headers:ownerHeaders,
    body:JSON.stringify({operation:'analyse-inbound',id:forbiddenId,consent:true})});
  assert.equal(scoped.status,404);
  const missing=await fetch(base+'/api/inbox');
  assert.equal(missing.status,401);

  browser=await chromium.launch(process.env.SIMA_BROWSER_CHANNEL?{channel:process.env.SIMA_BROWSER_CHANNEL}:{});
  for(const width of [360,390,768]){
    const context=await browser.newContext({viewport:{width,height:840},hasTouch:true,isMobile:width<768});
    await context.addCookies([{name:'__Host-sima_login',value:session,url:base.replace('http:','https:')+'/',secure:true,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    await page.goto(base+'/business?view=inbox',{waitUntil:'domcontentloaded'});
    const inbox=page.locator('.smart-inbox');
    try{
      await inbox.getByRole('heading',{name:'Smart Inbox',exact:true}).waitFor({timeout:15_000});
      await inbox.getByText('Gmail quote request').waitFor({timeout:15_000});
    }catch(error){
      const status=await inbox.locator('.inbox-notice').allTextContents();
      const content=await page.locator('body').innerText({timeout:2000}).catch(()=>'');
      throw Error(`Inbox did not load at ${width}px (${new URL(page.url()).pathname}). ${status.join(' ')} ${content.slice(0,300)}`,{cause:error});
    }
    assert.equal(await inbox.getByText('Private other workspace').count(),0);
    const sources=inbox.getByRole('group',{name:'Message source'});
    await sources.getByRole('button',{name:'Gmail',exact:true}).click();
    assert.equal(await inbox.getByText('Outlook supplier invoice').count(),0);
    await sources.getByRole('button',{name:'Outlook',exact:true}).click();
    await inbox.getByText('Outlook supplier invoice').waitFor();
    await sources.getByRole('button',{name:'WhatsApp',exact:true}).click();
    await inbox.getByText('WhatsApp message',{exact:true}).waitFor();
    await assertMobile(page,inbox,width);
    await inbox.getByRole('button',{name:'Connections',exact:true}).click();
    await inbox.getByRole('heading',{name:'WhatsApp Business',exact:true}).waitFor();
    if(metaSecret){
      await inbox.getByText('Connect Gmail',{exact:true}).click();
      await inbox.getByRole('textbox',{name:'Allowed senders or domains',exact:true}).fill('example.test');
      await inbox.getByRole('button',{name:'Continue to Gmail',exact:true}).waitFor();
      await inbox.getByText('Connect Outlook',{exact:true}).click();
      await inbox.getByRole('button',{name:'Continue to Outlook',exact:true}).waitFor();
    }
    await assertMobile(page,inbox,width);
    await inbox.getByRole('button',{name:'Connections',exact:true}).click();
    if(width===360){
      await inbox.getByRole('button',{name:'Review',exact:true}).click();
      await inbox.getByLabel(/I may use this message/).check();
      await inbox.getByRole('button',{name:'Review message',exact:true}).click();
      await inbox.getByRole('heading',{name:'Records to create',exact:true}).waitFor();
      await inbox.getByLabel('Lead',{exact:true}).uncheck();
      await inbox.getByLabel('Task',{exact:true}).check();
      await inbox.getByLabel(/Title/).fill('Call the WhatsApp customer');
      await assertMobile(page,inbox,width);
      await inbox.getByRole('button',{name:'Create selected',exact:true}).click();
      await inbox.getByText('Approved records created.',{exact:true}).waitFor();
      const saved=await (await fetch(base+'/api/workspace',{headers:ownerHeaders})).json();
      assert.equal(saved.data.jobs.flatMap(job=>job.tasks).filter(task=>task.title==='Call the WhatsApp customer').length,1);
    }
    if(width===390){
      await inbox.getByRole('button',{name:'Paste a message',exact:true}).click();
      await inbox.getByLabel('Message or conversation',{exact:true}).fill('Please call about a quote for new business cards.');
      await inbox.getByLabel(/I may use this message/).check();
      await inbox.getByRole('button',{name:'Review message',exact:true}).click();
      await inbox.getByRole('heading',{name:'Message evidence',exact:true}).waitFor();
      await assertMobile(page,inbox,width);
      await inbox.getByRole('button',{name:'Delete source message',exact:true}).click();
      await inbox.getByText('Source message removed.',{exact:true}).waitFor();
    }
    await context.close();
  }
  console.log('PASS: Reviewed Gmail, Outlook and WhatsApp inbox views at 360, 390 and 768 px, with source isolation and linked task creation.');
}finally{
  await browser?.close();
  for(const table of ['inbound_messages','mailbox_connections','mailbox_oauth_attempts','whatsapp_connections','whatsapp_sender_preferences',
    'inbox_sender_feedback','intake_proposals','audit_log'])db.prepare('DELETE FROM '+table+' WHERE workspace_id IN (?,?)').run(workspace,other);
  db.prepare('DELETE FROM sima_login_sessions WHERE token_hash=?').run(digest);
  db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(workspace);
  db.prepare('DELETE FROM sima_hub_users WHERE id=?').run(workspace);
  db.close();
}

async function assertMobile(page,inbox,width){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Horizontal overflow at ${width}px`);
  const small=await inbox.locator('button:visible, summary:visible, select:visible').evaluateAll(items=>items
    .filter(item=>item.getBoundingClientRect().height<43.99).map(item=>[item.textContent.trim(),item.getBoundingClientRect().height]));
  assert.deepEqual(small,[],`Inbox controls below 44 px at ${width}px`);
}
