'use client';
import {useState} from 'react';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {BusinessTrendChart} from './business-trend-chart';
import {financialSummary,priceFromMargin} from '../lib/connected-work';
import {
 ReceiptText,
 Plus,
 TrendingUp,
 ArrowDownRight,
 Calculator,
 CheckCircle2,
 Calendar,
 FileText,
 ArrowUpRight
} from 'lucide-react';

export function FinanceOverview({data,onOpen}:{data:Workspace,onOpen?:(view:string,tab?:string)=>void}){
 const totals=financialSummary(data);
 const [cost,setCost]=useState(0);
 const [margin,setMargin]=useState(30);

 let price:{price:number,profit:number}|null=null;
 try{
  price=priceFromMargin(cost,margin);
 }catch{}

 return (
  <div className="finance-overview" style={{display:'flex',flexDirection:'column',gap:'20px'}}>
   {/* Action Bar */}
   <div className="section-heading" style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
    <div>
     <span className="eyebrow" style={{color:'#746791'}}>FINANCIAL CONTROL & CASH FLOW</span>
     <h2 style={{margin:'2px 0',fontSize:'24px',color:'#30283b'}}>Your Money, In Focus</h2>
    </div>
    <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
     <button className="btn primary" onClick={()=>onOpen?.('create','Invoices')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <Plus size={16}/> Create invoice
     </button>
     <button className="btn" onClick={()=>onOpen?.('create','Quotations')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <FileText size={15}/> Create quotation
     </button>
     <button className="btn" onClick={()=>onOpen?.('create','Receipts')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <CheckCircle2 size={15}/> Receipts
     </button>
     <button className="btn" onClick={()=>onOpen?.('finance','Tax filings')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <Calendar size={15}/> Tax filings
     </button>
    </div>
   </div>

   {/* Financial KPI Cards */}
   <div className="stats" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))',gap:'12px'}}>
    <div className="panel" style={{padding:'16px',borderRadius:'12px',background:'#fff',borderLeft:'4px solid #15803d'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Recorded Receipts</span>
     <strong style={{fontSize:'22px',color:'#15803d',display:'block',margin:'4px 0'}}>{money(totals.paid)}</strong>
     <small style={{color:'#15803d'}}>Cleared customer payments</small>
    </div>
    <div className="panel" style={{padding:'16px',borderRadius:'12px',background:'#fff',borderLeft:'4px solid #c2410c'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Outstanding Invoices</span>
     <strong style={{fontSize:'22px',color:'#c2410c',display:'block',margin:'4px 0'}}>{money(totals.outstanding)}</strong>
     <small style={{color:'#c2410c'}}>Due across issued invoices</small>
    </div>
    <div className="panel" style={{padding:'16px',borderRadius:'12px',background:'#fff',borderLeft:'4px solid #525251'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Recorded Expenses</span>
     <strong style={{fontSize:'22px',color:'#525251',display:'block',margin:'4px 0'}}>{money(totals.expenses)}</strong>
     <small style={{color:'#525251'}}>Business expenditure logged</small>
    </div>
    <div className="panel" style={{padding:'16px',borderRadius:'12px',background:'#fff',borderLeft:'4px solid #746791'}}>
     <span style={{fontSize:'12px',color:'#6b7280',fontWeight:600}}>Net Cash Movement</span>
     <strong style={{fontSize:'22px',color:'#746791',display:'block',margin:'4px 0'}}>{money(totals.net)}</strong>
     <small style={{color:'#746791'}}>Receipts minus expenses</small>
    </div>
   </div>

   {/* Financial Visual Chart */}
   <section className="panel chart-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e2dceb'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
     <div>
      <span className="eyebrow" style={{color:'#746791'}}>CASH TIMELINE</span>
      <h3 style={{fontSize:'18px',color:'#30283b',margin:'2px 0'}}>Recorded Income & Expenses</h3>
     </div>
     <small style={{color:'#888',fontSize:'12px'}}>Historical documents & logged entries</small>
    </div>
    <BusinessTrendChart data={data}/>
   </section>

   {/* Interactive Profit Margin Calculator */}
   <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e2dceb'}}>
    <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'8px'}}>
     <Calculator size={18} style={{color:'#746791'}}/>
     <span className="eyebrow" style={{color:'#746791',margin:0}}>PROFIT CALCULATOR</span>
    </div>
    <h3 style={{fontSize:'18px',color:'#30283b',margin:'0 0 6px 0'}}>Pricing & Profit Margin Estimator</h3>
    <p style={{fontSize:'13px',color:'#6b7280',margin:'0 0 16px 0'}}>
     Calculate selling prices based on direct supplier or labour costs and target gross profit margins.
    </p>

    <div className="form-grid">
     <label className="field">
      <span>Total Job / Unit Cost (ZAR)</span>
      <input
       type="number"
       min="0"
       max="1000000000"
       value={cost}
       onChange={e=>setCost(Number(e.target.value))}
       style={{fontSize:'15px',fontWeight:600}}
      />
     </label>
     <label className="field">
      <span>Target Gross Margin (%)</span>
      <input
       type="number"
       min="0"
       max="99.99"
       step="0.1"
       value={margin}
       onChange={e=>setMargin(Number(e.target.value))}
       style={{fontSize:'15px',fontWeight:600}}
      />
     </label>
    </div>

    {price?(
     <div style={{marginTop:'14px',padding:'14px 18px',borderRadius:'10px',background:'#faf9fc',border:'1px solid #ede7f5',display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'10px'}}>
      <div>
       <span style={{fontSize:'12px',color:'#6b7280'}}>Recommended Selling Price:</span>
       <strong style={{fontSize:'20px',color:'#15803d',display:'block'}}>{money(price.price)}</strong>
      </div>
      <div>
       <span style={{fontSize:'12px',color:'#6b7280'}}>Estimated Gross Profit:</span>
       <strong style={{fontSize:'20px',color:'#30283b',display:'block'}}>{money(price.profit)}</strong>
      </div>
      <button className="btn small" onClick={()=>onOpen?.('create','Quotations')} style={{borderColor:'#bca9d6',color:'#746791'}}>
       Apply to quotation ↗
      </button>
     </div>
    ):(
     <p role="alert" style={{color:'#b91c1c',fontSize:'13px'}}>Enter a valid cost and a margin between 0 and 99.99%.</p>
    )}
   </section>
  </div>
 );
}
