'use client';
import {AlertCircle,ArrowRight,CalendarClock,PackageSearch,WalletCards} from 'lucide-react';
import {cashFlowSignals} from '../lib/cash-flow-signals';
import {money,type Workspace} from '../lib/workspace';

export function CashFlowRadar({data,onOpen,compact=false}:{data:Workspace;onOpen:(view:string,tab?:string)=>void;compact?:boolean}){
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
 const signals=cashFlowSignals(data,today);
 return <section className={'panel cash-radar'+(compact?' compact':'')} aria-label="Cash and business signals">
  <header><div><span className="eyebrow">CASH & BUSINESS RADAR</span><h3>{compact?'Coming up in the next 30 days':'What could affect your cash next?'}</h3></div>{!compact&&<p>Based on recorded workspace entries. This is a planning view, not a bank balance or tax calculation.</p>}</header>
  <div className="cash-radar-grid">
   <button onClick={()=>onOpen('create','Invoices')}><WalletCards size={18}/><span><b>{money(signals.collectionPotential)}</b><small>Invoiced and due within 30 days</small></span><ArrowRight size={15}/></button>
   <button onClick={()=>onOpen('finance','Expenses & purchases')}><AlertCircle size={18}/><span><b>{money(signals.monthlyExpensePace)}</b><small>Monthly recorded expense pace</small></span><ArrowRight size={15}/></button>
   <button onClick={()=>onOpen('finance','Products & stock')}><PackageSearch size={18}/><span><b>{signals.lowStock.length}</b><small>Products at or below reorder level</small></span><ArrowRight size={15}/></button>
   <button onClick={()=>onOpen('finance','Tax filings')}><CalendarClock size={18}/><span><b>{signals.upcomingTax.length}</b><small>Tax dates you entered, due in 30 days</small></span><ArrowRight size={15}/></button>
  </div>
  {!compact&&<div className="cash-radar-followup"><span><b>{money(signals.overdueBalance)}</b> overdue to collect</span><span><b>{signals.unmatchedBank}</b> bank entries to match</span><span><b>{signals.scansToReview}</b> scanned documents to review</span></div>}
 </section>;
}
