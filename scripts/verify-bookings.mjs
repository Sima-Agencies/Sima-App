import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {bookingSettingsSchema,bookingSlots,bookingStartAllowed,endOfSlot} from '../lib/booking.ts';

const settings=bookingSettingsSchema.parse({enabled:true,weekdays:[1,2,3,4,5],openTime:'09:00',closeTime:'11:00',slotMinutes:60,noticeHours:0});
const now=new Date('2026-11-30T06:00:00.000Z');
assert.deepEqual(bookingSlots(settings,'2026-11-30',[],now),['2026-11-30T09:00','2026-11-30T10:00']);
assert.deepEqual(bookingSlots(settings,'2026-11-30',[{startAt:'2026-11-30T09:00',endAt:'2026-11-30T10:00'}],now),['2026-11-30T10:00']);
assert.deepEqual(bookingSlots(settings,'2026-12-05',[],now),[]);
assert.equal(bookingStartAllowed(settings,'2026-11-30T11:00',now),false);
assert.equal(endOfSlot('2026-11-30T10:00',60),'2026-11-30T11:00');

const db=new DatabaseSync(':memory:');
const migration=readFileSync('drizzle/0012_bookings.sql','utf8').replaceAll('--> statement-breakpoint','');
db.exec(migration);db.exec(migration);
db.prepare('INSERT INTO sima_booking_schedules VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run('workspace','token',1,'[1,2,3,4,5]','09:00','17:00',60,0,60,'["Consultation"]','2026-11-30','2026-11-30');
const insert=db.prepare('INSERT INTO sima_bookings VALUES(?,?,?,?,?,?,?,?,?,?,?)');
insert.run('one','workspace','2026-11-30T09:00','2026-11-30T10:00','Client','client@example.com','','Consultation','','booked','2026-11-30');
assert.throws(()=>insert.run('two','workspace','2026-11-30T09:00','2026-11-30T10:00','Other','other@example.com','','Consultation','','booked','2026-11-30'));
db.prepare("UPDATE sima_bookings SET status='cancelled' WHERE id='one'").run();
insert.run('two','workspace','2026-11-30T09:00','2026-11-30T10:00','Other','other@example.com','','Consultation','','booked','2026-11-30');
assert.equal(db.prepare("SELECT COUNT(*) AS count FROM sima_bookings WHERE status='booked'").get().count,1);
db.close();
console.log('PASS: booking hours, occupied slots, cancellation, and duplicate protection.');
