import assert from 'node:assert/strict';
import {addTimelineDays,datePixel,dependencyCycle,zoomDays} from '../lib/job-timeline.ts';

assert.equal(datePixel('2026-12-11','2026-12-12','Week',840),120);
assert.equal(datePixel('2026-12-11','2026-12-18','Week',840),840);
for(const [zoom,days] of Object.entries(zoomDays)){
 assert.equal(datePixel('2026-12-11',addTimelineDays('2026-12-11',days),zoom,840),840);
}
assert.equal(addTimelineDays('2026-12-31',1),'2027-01-01');
assert.equal(dependencyCycle([{id:'a',startsAfter:'b'},{id:'b',startsAfter:'c'},{id:'c'}]),false);
assert.equal(dependencyCycle([{id:'a',startsAfter:'b'},{id:'b',startsAfter:'c'},{id:'c',startsAfter:'a'}]),true);
assert.equal(dependencyCycle([{id:'a',startsAfter:'a'}]),true);
console.log('PASS: Gantt zoom coordinates, year boundaries and dependency cycles.');
