import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {financialInsights} from '../lib/financial-insights';

export function FinancePulse({data}:{data:Workspace}){
 const insights=financialInsights(data);
 return <section className="panel form-panel finance-pulse"><span className="eyebrow">MONEY TO FOLLOW UP</span><h2>Receivables & sales pulse</h2><p>See which issued invoices need attention and how decided quotations are converting.</p><div className="finance-pulse-grid"><div><span>Invoices awaiting payment</span><strong>{insights.outstandingCount}</strong><small>Issued, with a remaining balance</small></div><div><span>Quotes awaiting an answer</span><strong>{insights.pendingQuotes}</strong><small>Sent quotations</small></div><div><span>Quote conversion</span><strong>{insights.quoteConversion===null?'—':insights.quoteConversion+'%'}</strong><small>{insights.decidedQuotes?insights.decidedQuotes+' accepted or declined quotations':'No decided quotations yet'}</small></div></div><h3>Invoice age</h3><div className="finance-aging"><div><span>Not yet overdue</span><strong>{money(insights.aging.current)}</strong></div><div><span>1–30 days overdue</span><strong>{money(insights.aging.oneToThirty)}</strong></div><div><span>Over 30 days overdue</span><strong>{money(insights.aging.overThirty)}</strong></div></div><p>Calculated from saved due dates and recorded payments. Confirm settlement against your bank before closing an invoice.</p></section>;
}
