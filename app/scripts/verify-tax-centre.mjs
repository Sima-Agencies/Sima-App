import assert from 'node:assert/strict';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
import {taxFilingSchema,taxPeriodSummary} from '../lib/tax-centre.ts';
import {monthlyCashTrend} from '../lib/business-visuals.ts';
import {cashFlowSignals} from '../lib/cash-flow-signals.ts';

const empty=emptyWorkspace();
assert.deepEqual(empty.taxFilings,[]);
assert.deepEqual(workspaceSchema.parse({...empty,taxProfile:undefined,taxFilings:undefined}).taxFilings,[]);
assert.equal(empty.taxProfile.structure,'unspecified');

const filing={id:'tax-1',type:'vat',periodStart:'2026-10-01',periodEnd:'2026-10-31',dueDate:'2026-11-25',status:'preparing',createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z'};
assert.equal(taxFilingSchema.safeParse(filing).success,true);
assert.equal(taxFilingSchema.safeParse({...filing,periodEnd:'2026-09-30'}).success,false);
assert.equal(taxFilingSchema.safeParse({...filing,dueDate:'2026-13-25'}).success,false);
assert.equal(taxFilingSchema.safeParse({...filing,status:'filed'}).success,false);
assert.equal(taxFilingSchema.safeParse({...filing,status:'filed',submittedAt:'2026-11-20',confirmationRef:'SARS-123'}).success,true);

const data=workspaceSchema.parse({...empty,operatingRecords:[
 {id:'income-1',kind:'income',title:'Counter payment',amount:300,date:'2026-10-11',status:'completed',createdAt:'2026-10-11'},
 {id:'expense-1',kind:'expense',title:'Supplies',amount:80,date:'2026-10-12',status:'completed',createdAt:'2026-10-12'},
 {id:'expense-2',kind:'expense',title:'Unpaid bill',amount:90,date:'2026-10-13',status:'draft',createdAt:'2026-10-13'}
]});
assert.deepEqual(taxPeriodSummary(data,'2026-10-01','2026-10-31'),{invoiceCount:0,paymentCount:1,recordedReceipts:300,expenseCount:1,recordedExpenses:80});
const trend=monthlyCashTrend(data,'2026-11-16');
assert.equal(trend.length,6);
assert.deepEqual(trend.find(month=>month.key==='2026-10'),{key:'2026-10',label:'Oct',receipts:300,expenses:80});
assert.equal(trend.find(month=>month.key==='2026-11').receipts,0);
const invoice={id:'invoice-upcoming',jobId:'',customerId:'',quoteId:'',number:'INV-100',title:'Test invoice',lines:[{description:'Service',quantity:1,rate:100}],notes:'',status:'sent',dueDate:'2026-11-29',paidAt:'',createdAt:'2026-11-01',brand:empty.brand};
const radarData=workspaceSchema.parse({...data,invoices:[invoice,{...invoice,id:'invoice-paid',status:'paid',number:'INV-101'}],products:[{id:'product-1',name:'Product',openingStock:2,reorderAt:3,createdAt:'2026-11-01'}],taxFilings:[taxFilingSchema.parse(filing)]});
const signals=cashFlowSignals(radarData,'2026-11-16');
assert.equal(signals.collectionPotential,100);
assert.equal(signals.monthlyExpensePace,80/3);
assert.equal(signals.lowStock.length,1);
assert.equal(signals.upcomingTax.length,1);
console.log('Tax preparation and cash trend checks passed.');
