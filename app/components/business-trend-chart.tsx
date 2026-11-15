'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {monthlyCashTrend} from '../lib/business-visuals';

export function BusinessTrendChart({data}:{data:Workspace}){
 const months=monthlyCashTrend(data);
 const [selected,setSelected]=useState(months.length-1);
 const current=months[Math.min(selected,months.length-1)];
 const max=Math.max(1,...months.flatMap(month=>[month.receipts,month.expenses]));
 const x=(index:number)=>55+index*102;
 const y=(amount:number)=>202-(amount/max)*150;
 const line=(kind:'receipts'|'expenses')=>months.map((month,index)=>`${x(index)},${y(month[kind])}`).join(' ');
 const hasRecords=months.some(month=>month.receipts>0||month.expenses>0);
 return <div className="business-trend-chart"><div className="trend-legend"><span><i className="receipts"/>Recorded receipts</span><span><i className="expenses"/>Recorded expenses</span><small>Last six months · ZAR</small></div><div className="trend-plot"><svg viewBox="0 0 620 250" role="group" aria-label="Monthly recorded receipts and expenses" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="trend-receipts-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#746791" stopOpacity=".24"/><stop offset="100%" stopColor="#746791" stopOpacity="0"/></linearGradient></defs>{[0,.25,.5,.75,1].map(level=><g key={level}><line x1="54" x2="574" y1={202-level*150} y2={202-level*150} className="trend-gridline"/><text x="45" y={206-level*150} textAnchor="end" className="trend-axis">{Math.round(max*level).toLocaleString('en-ZA',{notation:'compact'})}</text></g>)}<polygon points={`55,202 ${line('receipts')} 565,202`} fill="url(#trend-receipts-fill)"/><polyline points={line('receipts')} className="trend-line receipts"/><polyline points={line('expenses')} className="trend-line expenses"/>{months.map((month,index)=><g key={month.key} role="button" tabIndex={0} aria-label={`${month.label}: receipts ${money(month.receipts)}, expenses ${money(month.expenses)}`} onMouseEnter={()=>setSelected(index)} onFocus={()=>setSelected(index)} onClick={()=>setSelected(index)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelected(index)}}}><rect className="trend-hit" x={x(index)-48} y="24" width="96" height="190"/><circle className={'trend-dot receipts '+(selected===index?'selected':'')} cx={x(index)} cy={y(month.receipts)} r={selected===index?6:4}/><circle className={'trend-dot expenses '+(selected===index?'selected':'')} cx={x(index)} cy={y(month.expenses)} r={selected===index?6:4}/><text x={x(index)} y="231" textAnchor="middle" className={'trend-month '+(selected===index?'selected':'')}>{month.label}</text></g>)}<line x1={x(selected)} x2={x(selected)} y1="26" y2="202" className="trend-cursor"/></svg></div><div className="trend-detail" role="status"><b>{current.label}</b><span>Received <strong>{money(current.receipts)}</strong></span><span>Expenses <strong>{money(current.expenses)}</strong></span></div>{!hasRecords&&<p className="trend-empty">Record a payment or expense to see your trend. No sample figures are shown here.</p>}</div>;
}
