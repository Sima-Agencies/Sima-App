import assert from 'node:assert/strict';
import {parseBankCsv} from '../lib/reconciliation.ts';

const input='date,description,amount,reference\n2026-11-10,"Payment, client",250.00,ABC\n2026-11-10,"Payment, client",250.00,ABC\n2026-11-11,Supplier,-80.50,XYZ\n';
const first=parseBankCsv(input);
assert.equal(first.length,3,'Repeated equal entries may be real separate transactions');
assert.equal(first[0].description,'Payment, client');
assert.equal(first[2].amount,-80.5);
assert.equal(parseBankCsv(input,first).length,0,'Reimport does not duplicate the statement');
assert.equal(parseBankCsv(input,first.slice(0,1)).length,2,'Partly imported statement retains extra occurrences');
assert.throws(()=>parseBankCsv('date,description,amount\n2026-02-31,Wrong,2'),/Check statement row/);
assert.throws(()=>parseBankCsv('date,description,amount\n2026-11-10,Zero,0'),/Check statement row/);
console.log('Bank statement CSV verification passed.');
