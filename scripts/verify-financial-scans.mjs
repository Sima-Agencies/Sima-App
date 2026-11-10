import assert from 'node:assert/strict';
import {financialScanSchema,proofConsistency} from '../lib/financial-scans.ts';
import {financialInsights} from '../lib/financial-insights.ts';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';

const empty=emptyWorkspace();
assert.deepEqual(empty.financialScans,[]);
assert.deepEqual(workspaceSchema.parse({...empty,financialScans:undefined}).financialScans,[]);
const scan=financialScanSchema.parse({id:'scan-1',kind:'proof-of-payment',fileId:'file-1',fileName:'proof.pdf',amount:100,reference:'INV-1',date:'2026-11-10',createdAt:'2026-11-10T12:00:00Z'});
assert.equal(proofConsistency(scan,{number:'INV-1'},100).status,'consistent');
assert.equal(proofConsistency({...scan,amount:110},{number:'INV-1'},100).status,'review');
assert.equal(proofConsistency({...scan,reference:'different'},{number:'INV-1'},100).status,'review');
assert.equal(proofConsistency(scan,undefined,100).status,'unlinked');
const insights=financialInsights(empty,'2026-11-10');
assert.equal(insights.outstandingCount,0);
assert.equal(insights.quoteConversion,null);
console.log('Financial scan and insight checks passed.');
