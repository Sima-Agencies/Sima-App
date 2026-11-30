import type {Workspace} from './workspace.ts';
import {invoiceAmounts} from './business-suite.ts';
import {stockOnHand,stockTracked} from './commerce.ts';

const day=(value:string)=>value.slice(0,10);
const plusDays=(date:string,count:number)=>{const value=new Date(date+'T12:00:00Z');value.setUTCDate(value.getUTCDate()+count);return value.toISOString().slice(0,10)};

/** Planning signals from saved workspace records. No bank balance or tax liability is inferred. */
export function cashFlowSignals(data:Workspace,today:string){
 const end=plusDays(today,30),start=plusDays(today,-90);
 const dueInvoices=data.invoices.filter(invoice=>invoice.status!=='draft'&&invoice.status!=='paid'&&!invoice.details?.voided&&invoice.dueDate);
 const collectionPotential=dueInvoices.reduce((sum,invoice)=>day(invoice.dueDate)>=today&&day(invoice.dueDate)<=end?sum+invoiceAmounts(invoice.lines,invoice.details).balance:sum,0);
 const overdueBalance=dueInvoices.reduce((sum,invoice)=>day(invoice.dueDate)<today?sum+invoiceAmounts(invoice.lines,invoice.details).balance:sum,0);
 const recentExpenses=(data.operatingRecords||[]).filter(record=>record.kind==='expense'&&record.status==='completed'&&day(record.date)>=start&&day(record.date)<=today);
 const monthlyExpensePace=recentExpenses.reduce((sum,record)=>sum+record.amount,0)/3;
 const lowStock=data.products.filter(product=>product.active&&stockTracked(product,data.stockMovements)&&stockOnHand(product,data.stockMovements)<=product.reorderAt);
 const upcomingTax=data.taxFilings.filter(filing=>filing.status!=='filed'&&filing.dueDate&&day(filing.dueDate)>=today&&day(filing.dueDate)<=end);
 const unmatchedBank=data.bankTransactions.filter(entry=>!entry.matchType||!entry.matchId).length;
 const scansToReview=data.financialScans.filter(scan=>scan.reviewStatus==='needs-review').length;
 return {collectionPotential,overdueBalance,monthlyExpensePace,lowStock,upcomingTax,unmatchedBank,scansToReview};
}
