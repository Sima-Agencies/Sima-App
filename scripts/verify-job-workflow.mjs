import assert from 'node:assert/strict';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
import {crmDealSchema} from '../lib/crm.ts';
import {monthlyCashTrend} from '../lib/business-visuals.ts';
import {acceptQuote,applyQuoteWorkflows,documentSent,convertProformaToInvoice,findJobForDocument,jobReadiness,proformaDepositReady,setDepositRequired,recordDepositManually,startWork,duplicateJob} from '../lib/job-workflow.ts';
let n=0;const uid=()=>'id'+(++n);
const brand={...emptyWorkspace().brand,business:'SIMA Digital Agencies'};
const lines=[{description:'Brand Identity Package',quantity:1,rate:10000}];
const base=(o={})=>({id:'q1',customerId:'c1',number:'QUO-0001',title:'Brand identity',lines,notes:'Logo and kit',status:'sent',createdAt:'2026-11-01',brand,...o});
let w=workspaceSchema.parse({...emptyWorkspace(),quotes:[base(),base({id:'p1',number:'PRO-0001',documentType:'proforma',title:'Website refresh'})],crmDeals:[
 crmDealSchema.parse({id:'deal1',title:'Brand identity',contactId:'c1',quoteId:'q1',stage:'Proposal',value:9000,nextFollowUp:'2026-11-30',createdAt:'2026-11-01'}),
 crmDealSchema.parse({id:'other-deal',title:'Separate sale',contactId:'c2',quoteId:'another',stage:'Proposal',createdAt:'2026-11-01'}),
]});

// 1 Accept once, repeat: one linked pro forma, no early job.
let r=acceptQuote(w,'q1',uid);assert.equal(r.created,true);assert.equal(r.data.jobs.length,0);assert.equal(r.data.quotes[0].status,'accepted');
assert.equal(r.data.quotes.find(q=>q.id===r.proformaId).sourceQuoteId,'q1');
assert.equal(r.data.quotes.find(q=>q.id===r.proformaId).details.depositPercent,50);
assert.equal(r.data.crmDeals[0].stage,'Won');assert.equal(r.data.crmDeals[0].value,10000);
assert.equal(r.data.crmDeals[0].activities.length,1);assert.equal(r.data.crmDeals[1].stage,'Proposal');
let again=acceptQuote(r.data,'q1',uid);assert.equal(again.created,false);assert.equal(again.proformaId,r.proformaId);
assert.equal(again.data.quotes.length,3);assert.equal(again.data.jobs.length,0);
assert.equal(again.data.crmDeals[0].activities.length,1,'repeated acceptance adds no history');
assert.throws(()=>acceptQuote(w,'p1',uid),/pro forma/);
assert.equal(w.jobs.length,0,'input is not mutated');

// 2 No work before the recorded deposit; reaching it creates exactly one linked job.
const issued=structuredClone(r.data);issued.quotes.find(q=>q.id===r.proformaId).status='sent';
assert.equal(proformaDepositReady(issued,r.proformaId),false);
assert.throws(()=>documentSent(issued,{kind:'proforma',id:r.proformaId}),/deposit/);
const partial=structuredClone(issued);partial.quotes.find(q=>q.id===r.proformaId).details.payments.push({id:'deposit-a',amount:2000,date:'2026-11-03',reference:'EFT'});
assert.equal(proformaDepositReady(partial,r.proformaId),false);
const paid=structuredClone(partial);paid.quotes.find(q=>q.id===r.proformaId).details.payments.push({id:'deposit-b',amount:3000,date:'2026-11-04',reference:'EFT'});
assert.equal(proformaDepositReady(paid,r.proformaId),true);
assert.equal(applyQuoteWorkflows(partial,issued,uid).jobs.length,0,'an insufficient deposit cannot create work');
assert.equal(applyQuoteWorkflows(paid,partial,uid).jobs.length,1,'the workspace save creates work when the deposit arrives');
let s=documentSent(paid,{kind:'proforma',id:r.proformaId},{uid});assert.equal(s.outcome,'created');
assert.equal(s.data.jobs.length,1);assert.equal(s.data.jobs[0].quoteId,'q1');
assert.deepEqual(s.data.jobs[0].documentIds,['q1',r.proformaId]);
assert.equal(s.data.crmDeals[0].projectId,s.jobId);
assert.equal(documentSent(s.data,{kind:'proforma',id:r.proformaId},{uid}).outcome,'unchanged');
assert.equal(applyQuoteWorkflows(s.data,paid,uid).jobs.length,1,'a repeated save cannot create another job');
assert.equal(jobReadiness(s.data,s.data.jobs[0]).state,'ready');
assert.equal(startWork(s.data,s.jobId).jobs[0].status,'in_progress');
assert.equal(workspaceSchema.parse(s.data).jobs[0].documentIds[0],'q1','round-trips the schema');

const inv={id:'i1',jobId:'',customerId:'c1',quoteId:'',number:'INV-0001',title:'Brand identity',lines,notes:'',status:'draft',dueDate:'',paidAt:'',createdAt:'2026-11-02',brand,details:{payments:[...paid.quotes.find(q=>q.id===r.proformaId).details.payments]}};
const converted=convertProformaToInvoice(s.data,r.proformaId,inv);
assert.equal(converted.invoices[0].jobId,s.jobId);
assert.equal(converted.invoices[0].details.payments.length,2,'deposit is carried onto final invoice');
assert.equal(monthlyCashTrend(s.data,'2026-11-16').at(-1).receipts,5000,'deposit appears in cash movement before the final invoice');
assert.equal(monthlyCashTrend(converted,'2026-11-16').at(-1).receipts,5000,'conversion cannot count the deposit twice');
assert.equal(convertProformaToInvoice(converted,r.proformaId,{...inv,id:'i-again'}).invoices.length,1);

// 3 No quote: proforma sent, resend, convert -> same job
let np=workspaceSchema.parse({...emptyWorkspace(),quotes:[base({id:'p2',documentType:'proforma',number:'PRO-0002',title:'Signage'})]});
const draft=structuredClone(np);draft.quotes[0].status='draft';
assert.throws(()=>documentSent(draft,{kind:'proforma',id:'p2'}),/Issue the document/);
assert.equal(draft.jobs.length,0,'a draft or an opened WhatsApp message creates no job');
let a=documentSent(np,{kind:'proforma',id:'p2'},{uid});assert.equal(a.outcome,'created');
let b=documentSent(a.data,{kind:'proforma',id:'p2'},{uid});assert.equal(b.outcome,'unchanged');assert.equal(b.data.jobs.length,1,'resend');
let c=documentSent(b.data,{kind:'proforma',id:'p2'},{uid});assert.equal(c.data.jobs.length,1,'retry');
const finalInv={...inv,id:'i2',number:'INV-0002',quoteId:'',jobId:'',status:'sent'};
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
