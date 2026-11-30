'use client';
import {useState} from 'react';
import {WorkspaceMetrics} from './workspace-metrics';
import type {Workspace} from '../lib/workspace';
import {money} from '../lib/workspace';
import {BusinessTrendChart} from './business-trend-chart';
import {CashFlowRadar} from './cash-flow-radar';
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
 ScanLine,
 ArrowUpRight
} from 'lucide-react';

export function FinanceOverview({data,onOpen,onNewInvoice,mode='overview'}:{data:Workspace,mode?:'overview'|'pricing',onOpen?:(view:string,tab?:string)=>void,onNewInvoice?:()=>void}){
 const totals=financialSummary(data);
 const [cost,setCost]=useState(0);
 const [margin,setMargin]=useState(30);

 let price:{price:number,profit:number}|null=null;
 try{
  price=priceFromMargin(cost,margin);
 }catch{}

 if(mode==='pricing')return (   <section className="panel form-panel" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e2dceb'}}>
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
       Open quotations ↗
      </button>
     </div>
    ):(
     <p role="alert" style={{color:'#b91c1c',fontSize:'13px'}}>Enter a valid cost and a margin between 0 and 99.99%.</p>
    )}
   </section>
);
 return (
  <div className="finance-overview" style={{display:'flex',flexDirection:'column',gap:'20px'}}>
   {/* Action Bar */}
   <div className="section-heading finance-title" style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'12px'}}>
    <div>
     <span className="eyebrow" style={{color:'#746791'}}>FINANCIAL CONTROL & CASH FLOW</span>
     <h2 style={{margin:'2px 0',fontSize:'24px',color:'#30283b'}}>Your Money, In Focus</h2>
    </div>
    <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}>
     <button className="btn lime" onClick={()=>onNewInvoice?onNewInvoice():onOpen?.('create','Invoices')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <Plus size={16}/> Create invoice
     </button>
     <button className="btn" onClick={()=>onOpen?.('create','Quotations')} style={{display:'inline-flex',alignItems:'center',gap:'6px'}}>
      <FileText size={15}/> Quotations
     </button>
     <button className="btn" onClick={()=>onOpen?.('create','Invoices')}><FileText size={15}/> Invoices</button>
     <button className="btn" onClick={()=>onOpen?.('finance','Scan documents')}><ScanLine size={15}/> Documents</button>
     <button className="btn" onClick={()=>onOpen?.('finance','Expenses & purchases')}><ArrowDownRight size={15}/> Expenses</button>

    </div>
   </div>

   <WorkspaceMetrics label="Financial summary" items={[
    {label:'Recorded receipts',value:money(totals.paid),description:'Customer payments recorded',icon:ReceiptText,tone:'lilac',onClick:()=>onOpen?.('create','Invoices')},
    {label:'Outstanding invoices',value:money(totals.outstanding),description:'Remaining on issued invoices',icon:FileText,tone:'peach',onClick:()=>onOpen?.('create','Invoices')},
    {label:'Recorded expenses',value:money(totals.expenses),description:'Business expenses entered',icon:ArrowDownRight,tone:'blue',onClick:()=>onOpen?.('finance','Expenses & purchases')},
    {label:'Net cash movement',value:money(totals.net),description:'Recorded receipts less expenses',icon:TrendingUp,tone:'sage'}
   ]}/>
   <CashFlowRadar data={data} onOpen={(view,tab)=>onOpen?.(view,tab)}/>

   {/* Financial Visual Chart */}
   <section className="panel chart-panel finance-trend-card" style={{borderRadius:'14px',padding:'24px',background:'#fff',border:'1px solid #e2dceb'}}>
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

  </div>
 );
}
