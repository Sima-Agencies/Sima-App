import assert from 'node:assert/strict';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
import {crmDealSchema} from '../lib/crm.ts';
import {acceptQuote,documentSent,convertProformaToInvoice,findJobForDocument,jobReadiness,setDepositRequired,recordDepositManually,startWork,duplicateJob} from '../lib/job-workflow.ts';
let n=0;const uid=()=>'id'+(++n);
const brand={...emptyWorkspace().brand,business:'SIMA Digital Agencies'};
const lines=[{description:'Brand Identity Package',quantity:1,rate:10000}];
const base=(o={})=>({id:'q1',customerId:'c1',number:'QUO-0001',title:'Brand identity',lines,notes:'Logo and kit',status:'sent',createdAt:'2026-11-01',brand,...o});
let w=workspaceSchema.parse({...emptyWorkspace(),quotes:[base(),base({id:'p1',number:'PRO-0001',documentType:'proforma',title:'Website refresh'})],crmDeals:[
 crmDealSchema.parse({id:'deal1',title:'Brand identity',contactId:'c1',quoteId:'q1',stage:'Proposal',value:9000,nextFollowUp:'2026-11-30',createdAt:'2026-11-01'}),
 crmDealSchema.parse({id:'other-deal',title:'Separate sale',contactId:'c2',quoteId:'another',stage:'Proposal',createdAt:'2026-11-01'}),
]});

// 1 Accept once, repeat, retry: one job
let r=acceptQuote(w,'q1',uid);assert.equal(r.created,true);assert.equal(r.data.jobs.length,1);assert.equal(r.data.quotes[0].status,'accepted');
assert.equal(r.data.crmDeals[0].stage,'Won');
assert.equal(r.data.crmDeals[0].projectId,r.jobId);
assert.equal(r.data.crmDeals[0].value,10000);
assert.equal(r.data.crmDeals[0].nextFollowUp,'');
assert.equal(r.data.crmDeals[0].activities.length,1);
assert.equal(r.data.crmDeals[1].stage,'Proposal','unrelated deals stay open');
let again=acceptQuote(r.data,'q1',uid);assert.equal(again.created,false);assert.equal(again.data.jobs.length,1);assert.equal(again.jobId,r.jobId);
assert.equal(again.data.crmDeals[0].activities.length,1,'repeated acceptance does not duplicate sales history');
assert.equal(workspaceSchema.parse(again.data).jobs[0].documentIds[0],'q1','round-trips the schema');
assert.throws(()=>acceptQuote(w,'p1',uid),/proforma/);
assert.equal(w.jobs.length,0,'input is not mutated');

// 2 Deposit gate
let d=setDepositRequired(r.data,r.jobId,50);let job=d.jobs[0];
assert.equal(jobReadiness(d,job).state,'awaiting_deposit');assert.equal(jobReadiness(d,job).due,5000);
assert.throws(()=>startWork(d,job.id),/Awaiting deposit/);
assert.throws(()=>recordDepositManually(d,job.id,{name:'Sima staff',role:'sima'}),/owner or an editor/);
assert.throws(()=>recordDepositManually(d,job.id,{name:'V',role:'viewer'}),/owner or an editor/);
// invoice issued from the quote; payments via existing workflow
const inv={id:'i1',jobId:'',customerId:'c1',quoteId:'q1',number:'INV-0001',title:'Brand identity',lines,notes:'',status:'sent',dueDate:'',paidAt:'',createdAt:'2026-11-02',brand,details:{payments:[{id:'a',amount:2000,date:'2026-11-03',reference:'EFT'}]}};
let s=documentSent({...d,invoices:[{...inv,details:{...inv.details}}]},{kind:'invoice',id:'i1'},{uid});
assert.equal(s.outcome,'linked');assert.equal(s.data.jobs.length,1,'invoice from quote reuses the job');assert.equal(s.data.invoices[0].jobId,job.id);
assert.equal(jobReadiness(s.data,s.data.jobs[0]).state,'awaiting_deposit','R2000 of R5000 is not enough');
const paid=structuredClone(s.data);paid.invoices[0].details.payments.push({id:'b',amount:3000,date:'2026-11-04',reference:'EFT'});
assert.equal(jobReadiness(paid,paid.jobs[0]).state,'ready');assert.equal(startWork(paid,job.id).jobs[0].status,'in_progress');
const manual=recordDepositManually(d,job.id,{name:'Owner',role:'owner'},'2026-11-05T08:00:00Z');
assert.equal(jobReadiness(manual,manual.jobs[0]).state,'ready');assert.match(jobReadiness(manual,manual.jobs[0]).reason,/Owner/);

// 3 No quote: proforma sent, resend, convert -> same job
let np=workspaceSchema.parse({...emptyWorkspace(),quotes:[base({id:'p2',documentType:'proforma',number:'PRO-0002',title:'Signage'})]});
const draft=structuredClone(np);draft.quotes[0].status='draft';
assert.throws(()=>documentSent(draft,{kind:'proforma',id:'p2'}),/Issue the document/);
assert.equal(draft.jobs.length,0,'a draft or an opened WhatsApp message creates no job');
let a=documentSent(np,{kind:'proforma',id:'p2'},{uid});assert.equal(a.outcome,'created');
let b=documentSent(a.data,{kind:'proforma',id:'p2'},{uid});assert.equal(b.outcome,'unchanged');assert.equal(b.data.jobs.length,1,'resend');
let c=documentSent(b.data,{kind:'proforma',id:'p2'},{uid});assert.equal(c.data.jobs.length,1,'retry');
const finalInv={...inv,id:'i2',number:'INV-0002',quoteId:'',jobId:''};
let conv=convertProformaToInvoice(c.data,'p2',finalInv);assert.equal(conv.invoices[0].jobId,a.jobId);assert.equal(conv.jobs.length,1);
assert.equal(convertProformaToInvoice(conv,'p2',{...finalInv,id:'i3'}).invoices.length,1,'conversion retry creates no second invoice');
let sent=documentSent(conv,{kind:'invoice',id:'i2'},{uid});assert.equal(sent.data.jobs.length,1);assert.equal(sent.jobId,a.jobId);

// 4 Ambiguity: two jobs claim the same document -> the user chooses
let amb=structuredClone(c.data);amb.jobs.push({...amb.jobs[0],id:'other',quoteId:''});amb.jobs[1].documentIds=['p2'];
assert.equal(findJobForDocument(amb,{kind:'proforma',id:'p2'}).state,'ambiguous');
let ask=documentSent(amb,{kind:'proforma',id:'p2'},{uid});assert.equal(ask.outcome,'choose');assert.equal(ask.candidates.length,2);
assert.equal(documentSent(amb,{kind:'proforma',id:'p2'},{chosenJobId:'other'}).jobId,'other');
assert.equal(documentSent(amb,{kind:'proforma',id:'p2'},{forceNew:true,uid}).data.jobs.length,3);
const original = structuredClone(s.data.jobs[0]);
original.tasks[1].parentTaskId = original.tasks[0].id;
original.tasks[1].dependsOnTaskIds = [original.tasks[0].id, 'unrelated-task'];
original.tasks[0].done = true;
original.tasks[0].stage = 'done';
original.checklist = [{ id: 'approval', title: 'Review final files', done: true }];
const copied = workspaceSchema.parse({ ...emptyWorkspace(), jobs: [duplicateJob(original, uid)] }).jobs[0];
assert.notEqual(copied.id, original.id);
assert.equal(copied.customerId, original.customerId);
assert.equal(copied.quoteId, '');
assert.equal(copied.deposit, undefined);
assert.equal(copied.tasks[0].stage, 'todo');
assert.equal(copied.tasks[1].parentTaskId, copied.tasks[0].id);
assert.deepEqual(copied.tasks[1].dependsOnTaskIds, [copied.tasks[0].id]);
assert.equal(copied.checklist[0].done, false);
assert.equal(original.tasks[0].done, true);
console.log('job workflow checks passed');
