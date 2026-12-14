import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const base=process.env.SIMA_TEST_ORIGIN||'http://127.0.0.1:5178';
const local=new URL(base);
assert.equal(local.hostname,'127.0.0.1','This integration test uses a disposable local database.');
const find=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?find(join(dir,entry.name)):[join(dir,entry.name)]);
const database=find('.wrangler/state/v3/d1').find(path=>path.endsWith('.sqlite')&&!path.endsWith('metadata.sqlite'));
assert.ok(database,'Initialize local D1 first.');
const db=new DatabaseSync(database);
db.exec('PRAGMA busy_timeout=10000');
for(const migration of ['0016_booking_delivery','0017_sales_delivery_events','0018_pasted_intake']){
 db.exec(readFileSync('drizzle/'+migration+'.sql','utf8'));
}
const workspace='test-intake:'+crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),grant=crypto.randomUUID();
const login=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});
const cookie=login.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ');
assert.ok(cookie);
const headers={cookie,origin:base,'Content-Type':'application/json'};
const api=(name)=>base+'/api/'+name+'?workspace='+encodeURIComponent(workspace);
const publicLink=base+'/api/booking/'+token;
const at=new Date().toISOString();
try{
 db.prepare('INSERT INTO sima_workspace_access VALUES(?,?,?,?,?)').run(grant,workspace,'seedy@sites.test','editor',at);
 db.prepare('INSERT INTO sima_hub_users VALUES(?,?,?,?)').run(workspace,'owner@example.test','Fixture Owner',at);
 db.prepare('INSERT INTO sima_booking_schedules VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
  .run(workspace,token,1,'[0,1,2,3,4,5,6]','09:00','17:00',60,0,60,'["Consultation"]',at,at);
 const opened=await fetch(api('booking'),{headers});
 assert.equal(opened.status,200);
 assert.equal((await opened.json()).emailConfigured,false,'Disable the real provider before running fixture bookings.');

 const startAt=new Date(Date.now()+86_400_000).toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'})+'T10:00';
 const incoming={startAt,name:'Fixture guest',email:'client@example.test',service:'Consultation',consent:true};
 const reserve=()=>fetch(publicLink,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify(incoming)});
 const results=await Promise.all([reserve(),reserve()]);
 assert.deepEqual(results.map(response=>response.status).sort(),[200,409]);
 const appointment=await results.find(response=>response.ok).json();
 const listing=await (await fetch(api('booking'),{headers})).json();
 assert.equal(listing.bookings.find(booking=>booking.id===appointment.id).service,'Consultation');
 assert.deepEqual(listing.delivery.map(item=>[item.kind,item.status]).sort(),[['booking_client','pending'],['booking_owner','pending']]);

 const send=(input)=>fetch(api('smart-intake'),{method:'POST',headers,body:JSON.stringify(input)});
 assert.equal((await fetch(api('smart-intake'),{method:'POST',headers:{...headers,origin:'https://external.test'},body:'{}'})).status,403);
 const reviewed=await send({operation:'analyse',text:'[12/12/2026, 09:14] Fixture: Quote for the new brochure. Call 082 123 4567.',consent:true});
 assert.equal(reviewed.status,200);
 const result=await reviewed.json();
 const create=()=>send({operation:'create',id:result.id,choices:[{action:'lead',title:'New brochure',customerName:'Fixture',phone:'0821234567'}]});
 assert.equal((await create()).status,200);
 assert.equal((await create()).status,409);
 const stored=await (await fetch(api('workspace'),{headers})).json();
 assert.equal(stored.data.contacts.length,1);
 assert.equal(stored.data.crmDeals.length,1);
 assert.match(stored.data.crmDeals[0].sourceRef,/^intake:/);
 assert.equal(JSON.stringify(stored.data).includes('[12/12/2026'),false);
 console.log('PASS: Public booking reserves once and queues both emails. Smart intake validates access and creates linked records once.');
}finally{
 for(const table of ['email_outbox','sima_bookings','sima_booking_schedules','intake_proposals','audit_log','sima_workspace_access'])db.prepare('DELETE FROM '+table+' WHERE workspace_id=?').run(workspace);
 db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(workspace);
 db.prepare('DELETE FROM sima_hub_users WHERE id=?').run(workspace);
 db.close();
}
