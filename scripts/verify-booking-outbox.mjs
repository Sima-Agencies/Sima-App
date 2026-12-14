import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {deliverBookingEmails,enqueueBookingEmail,retryAt} from '../lib/email-outbox.ts';

const sql=new DatabaseSync(':memory:');
for (const path of ['0000_absent_korath','0012_bookings','0016_booking_delivery']) {
 sql.exec(readFileSync('drizzle/'+path+'.sql','utf8'));
}
const db={prepare(statement){
 return {bind(...params){
  const query=sql.prepare(statement);
  return {
   async all(){return {results:query.all(...params)}},
   async first(){return query.get(...params)??null},
   async run(){return {meta:{changes:query.run(...params).changes}}},
  };
 }};
}};
const now=Date.parse('2026-12-14T07:00:00Z');
sql.prepare('INSERT INTO sima_bookings VALUES(?,?,?,?,?,?,?,?,?,?,?)')
 .run('booking-a','business-a','2026-12-17T10:00','2026-12-17T11:00','Test client','client@example.test','','Consultation','','booked',new Date(now).toISOString());
await enqueueBookingEmail(db,'business-a','booking-a','booking_owner','owner@example.test',now).run();
await enqueueBookingEmail(db,'business-a','booking-a','booking_client','client@example.test',now).run();
await enqueueBookingEmail(db,'business-b','booking-a','booking_client','other@example.test',now).run();
await enqueueBookingEmail(db,'business-a','booking-a','booking_owner','second@example.test',now).run();
assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM email_outbox').get().count,2);
const sent=[];
let firstOwner=true;
const provider={async send(message){
 sent.push(message);
 if(message.to==='owner@example.test'&&firstOwner){firstOwner=false;throw Error('Temporary provider error');}
}};
await Promise.all([deliverBookingEmails(db,provider,now),deliverBookingEmails(db,provider,now)]);
assert.equal(sent.length,2,'Concurrent passes claim each message only once');
assert.match(sent.find(item=>item.to==='client@example.test').text,/Consultation/);
assert.equal(sql.prepare("SELECT status FROM email_outbox WHERE kind='booking_client'").get().status,'accepted');
await deliverBookingEmails(db,provider,now+1);
assert.equal(sent.length,2,'No attempt before back-off expires');
await deliverBookingEmails(db,provider,retryAt(1,now));
assert.equal(sent.length,3);
assert.equal(sent[2].idempotencyKey,sent.find(item=>item.to==='owner@example.test').idempotencyKey);
assert.equal(sql.prepare("SELECT status FROM email_outbox WHERE kind='booking_owner'").get().status,'accepted');
assert.equal(retryAt(6,now),null);
sql.close();
console.log('PASS: Booking outbox uses workspace boundaries, unique deliveries, safe concurrent claims and retries.');
