import assert from 'node:assert/strict';
import {emptyWorkspace} from '../lib/workspace.ts';
import {businessInsight,reviewSchema,restrictedFileIds} from '../lib/admin-insights.ts';
const w=emptyWorkspace();const review=reviewSchema.parse({});
w.compliance=[{id:'tax',title:'Tax',category:'Tax compliance',fileId:'tax-file',reviewDate:'2030-01-01',notes:''},{id:'cipc',title:'CIPC',category:'CIPC',fileId:'missing-file',reviewDate:'2030-01-01',notes:''},{id:'csd',title:'CSD',category:'CSD',fileId:'csd-file',reviewDate:'2020-01-01',notes:''}];
const insight=businessInsight(w,[{id:'tax-file',category:'Documents'},{id:'csd-file',category:'Documents'}],review,'2026-10-27T12:00:00Z');
assert.equal(insight.complianceScore,25,'Missing and overdue attachments must not count as ready');assert.equal(insight.overdueReviews,1);assert.equal(insight.fundingScore,0,'Compliance upload is not funding eligibility');assert.ok(restrictedFileIds(w).has('tax-file'));
assert.equal(reviewSchema.safeParse({evidenceUrl:'javascript:alert(1)'}).success,false);
console.log('PASS: readiness excludes missing/overdue files, funding baseline is honest and evidence URLs are bounded.');
