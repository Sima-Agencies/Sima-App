'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {ActivityChart} from '../app/hub-tools';
import {financialSummary,priceFromMargin} from '../lib/connected-work';
export function FinanceOverview({data}:{data:Workspace}){
 const totals=financialSummary(data),[cost,setCost]=useState(0),[margin,setMargin]=useState(30);
 let price:{price:number,profit:number}|null=null;try{price=priceFromMargin(cost,margin)}catch{}
 return <><section className="panel chart-panel"><h2>Financial activity</h2><p>Updates from saved quotations and invoices. External bank feeds are not connected.</p><ActivityChart data={data}/></section><div className="stats">{[['Recorded receipts',totals.paid],['Outstanding issued invoices',totals.outstanding],['Recorded paid expenses',totals.expenses],['Recorded net movement',totals.net]].map(([label,value])=><div key={String(label)}><span>{label}</span><strong>{money(Number(value))}</strong><small>From saved records</small></div>)}</div><section className="panel form-panel"><span className="eyebrow">PRICE WITH PURPOSE</span><h2>Pricing & profit margin</h2><p>Work out a selling price from your cost and target gross margin. Tax, payment fees and other overheads must be included in your cost if relevant.</p><div className="form-grid"><label className="field"><span>Total cost (ZAR)</span><input type="number" min="0" max="1000000000" value={cost} onChange={e=>setCost(Number(e.target.value))}/></label><label className="field"><span>Target margin (%)</span><input type="number" min="0" max="99.99" step="0.1" value={margin} onChange={e=>setMargin(Number(e.target.value))}/></label></div>{price?<p role="status">Selling price <strong>{money(price.price)}</strong> · Gross profit <strong>{money(price.profit)}</strong></p>:<p role="alert">Enter a valid cost and a margin between 0 and 99.99%.</p>}<p>Financial summaries reflect recorded activity; bank reconciliation and tax reporting are not connected.</p></section></>;
}
