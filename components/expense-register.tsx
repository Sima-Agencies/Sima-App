'use client';
import {useEffect,useRef,useState} from 'react';
import {Camera,Plus,ReceiptText} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {operatingRecordSchema,type OperatingRecord} from '../lib/business-records';
import {formatDate,formatMoney} from '../lib/format';

const categories=['General','Stock','Travel','Rent','Software','Equipment','Payroll','Utilities'];
const monthKey=(date:string)=>date.slice(0,7);
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
const monthTitle=(month:string)=>month?new Intl.DateTimeFormat('en-ZA',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z')):'No date';
type Filters={category:string;start:string;end:string;receipt:string};
const defaults:Filters={category:'',start:'',end:'',receipt:''};
const colours=['#70558e','#d6fa28','#a49ab7','#ebac72','#78688f','#bac869','#476858','#ceadd2'];

export function ExpenseRegister({data,save,readOnly,onScan}:{data:Workspace;save:(data:Workspace)=>Promise<boolean>;readOnly:boolean;onScan:()=>void}){
 const [filters,setFilters]=useState<Filters>(defaults),[filterOpen,setFilterOpen]=useState(false),[draft,setDraft]=useState<OperatingRecord|null>(null);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[undo,setUndo]=useState<OperatingRecord|null>(null);
 const dialog=useRef<HTMLDialogElement>(null),filterDialog=useRef<HTMLDialogElement>(null),touch=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{if(draft&&!dialog.current?.open)dialog.current?.showModal()},[draft]);
 useEffect(()=>{if(filterOpen)filterDialog.current?.showModal()},[filterOpen]);
 const records=data.operatingRecords||[];
 const expenses=records.filter(item=>item.kind==='expense'&&item.status!=='archived');
 const scans=data.financialScans.filter(scan=>scan.kind==='expense-receipt'||scan.kind==='supplier-invoice');
 const filtered=expenses.filter(item=>
  (!filters.category||(item.category||'General')===filters.category)&&
  (!filters.start||item.date>=filters.start)&&(!filters.end||Boolean(item.date)&&item.date<=filters.end)&&
  (!filters.receipt||(filters.receipt==='with')===Boolean(item.scanId))).sort((a,b)=>b.date.localeCompare(a.date));
 const groups=new Map<string,OperatingRecord[]>();
 for(const item of filtered){const month=monthKey(item.date);groups.set(month,[...(groups.get(month)||[]),item]);}
 const total=(items:OperatingRecord[])=>items.reduce((sum,item)=>sum+item.amount,0);
 const currentMonth=monthKey(today()),lastMonth=monthKey(new Date(Date.UTC(Number(currentMonth.slice(0,4)),Number(currentMonth.slice(5))-2,1)).toISOString());
 const categoryTotals=categories.map(name=>({name,value:total(filtered.filter(item=>(item.category||'General')===name))})).filter(item=>item.value>0);
 const all=total(filtered);
 const monthly=[{name:'Last month',value:total(expenses.filter(item=>monthKey(item.date)===lastMonth))},{name:'This month',value:total(expenses.filter(item=>monthKey(item.date)===currentMonth))}];
 const maxMonthly=Math.max(1,...monthly.map(item=>item.value));
 async function persist(record:OperatingRecord){
  if(readOnly||busy)return false;
  setBusy(true);
  try{
   const items=records.some(item=>item.id===record.id)?records.map(item=>item.id===record.id?record:item):[...records,record];
   const saved=await save({...data,operatingRecords:items});
   if(!saved)setNotice('Could not save the expense. Try again.');
   return saved;
  }finally{setBusy(false)}
 }
 async function archive(item:OperatingRecord){
  if(await persist({...item,status:'archived'})){setUndo(item);setNotice('Expense removed from the list.');}
 }
 function add(){
  setDraft(operatingRecordSchema.parse({id:crypto.randomUUID(),kind:'expense',title:'New expense',category:'General',date:today(),status:'completed',createdAt:new Date().toISOString()}));
 }
 const categoryStarts=categoryTotals.map((_,index)=>totalCategoryBefore(index));
 function totalCategoryBefore(index:number){return categoryTotals.slice(0,index).reduce((sum,item)=>sum+item.value,0)/all*100;}
 return <section className="expense-register">
  <header className="section-heading"><div><h1>Expenses</h1><p>Review business spending and link your receipts.</p></div><div className="button-row"><button className="btn" onClick={()=>setFilterOpen(true)}>Filters</button>{!readOnly&&<button className="btn lime" onClick={add}><Plus size={17}/> Add expense</button>}</div></header>
  {notice&&<p role="status">{notice} {undo&&<button className="text-btn" disabled={busy} onClick={async()=>{if(await persist(undo)){setUndo(null);setNotice('Expense restored.')}}}>Undo</button>}</p>}
  <details className="panel invoice-summary"><summary>Summary</summary>
   <div className="expense-summary-grid">
    <div><h2>By category</h2>{all>0?<svg viewBox="0 0 100 100" role="img" aria-label={categoryTotals.map(item=>item.name+' '+formatMoney(item.value)).join(', ')}><circle cx="50" cy="50" r="36" fill="none" stroke="var(--new-line)" strokeWidth="14"/>{categoryTotals.map((item,index)=>{
     const part=item.value/all*100,start=categoryStarts[index];
     return <circle key={item.name} cx="50" cy="50" r="36" fill="none" stroke={colours[index%colours.length]} strokeWidth="14" pathLength="100" strokeDasharray={part+' 100'} strokeDashoffset={-start} transform="rotate(-90 50 50)"/>;
    })}</svg>:<p>No expenses match these filters.</p>}
    <ul>{categoryTotals.map(item=><li key={item.name}>{item.name} · {formatMoney(item.value)}</li>)}</ul></div>
    <div><h2>Month comparison</h2>{monthly.map(item=><div className="expense-month-bar" key={item.name}><span>{item.name} · {formatMoney(item.value)}</span><progress aria-label={item.name} value={item.value} max={maxMonthly}/></div>)}</div>
   </div>
  </details>
  {Array.from(groups).map(([month,items])=><section key={month} className="expense-month">
   <h2><span>{monthTitle(month)}</span><strong>{formatMoney(total(items))}</strong></h2>
   {items.map(item=><article className="panel expense-card" key={item.id}
    onTouchStart={event=>{const point=event.touches[0];touch.current={x:point.clientX,y:point.clientY}}}
    onTouchEnd={event=>{const start=touch.current;touch.current=null;const end=event.changedTouches[0];if(!start||readOnly||busy)return;const dx=end.clientX-start.x,dy=end.clientY-start.y;if(Math.abs(dx)<85||Math.abs(dy)>30)return;if(dx<0)void archive(item);else setDraft({...item})}}>
    <ReceiptText size={21} aria-hidden="true"/>
    <div><h3>{item.title}</h3><p>{item.category||'General'} · {formatDate(item.date)}</p></div>
    <strong>{formatMoney(item.amount)}</strong>
    <div className="button-row">
     {item.scanId?<span className="badge">Receipt attached</span>:<button className="btn small" disabled={readOnly} onClick={()=>setDraft({...item})}>Add receipt</button>}
     {!readOnly&&<><button className="btn small" onClick={()=>setDraft({...item})}>Edit</button><button className="btn small" disabled={busy} onClick={()=>void archive(item)}>Remove</button></>}
    </div>
   </article>)}
  </section>)}
  {!filtered.length&&<p>No expenses match this view.</p>}
  <footer className="expense-total"><span>{filtered.length} {filtered.length===1?'expense':'expenses'}</span><strong>{formatMoney(all)}</strong></footer>
  <dialog ref={filterDialog} className="work-gantt-detail" aria-label="Expense filters" onClose={()=>setFilterOpen(false)}>
   <h2>Expense filters</h2>
   <label className="field"><span>Category</span><select value={filters.category} onChange={event=>setFilters({...filters,category:event.target.value})}><option value="">All categories</option>{categories.map(item=><option key={item}>{item}</option>)}</select></label>
   <label className="field"><span>From</span><input type="date" value={filters.start} onChange={event=>setFilters({...filters,start:event.target.value})}/></label>
   <label className="field"><span>To</span><input type="date" value={filters.end} min={filters.start} onChange={event=>setFilters({...filters,end:event.target.value})}/></label>
   <label className="field"><span>Receipt</span><select value={filters.receipt} onChange={event=>setFilters({...filters,receipt:event.target.value})}><option value="">All</option><option value="with">With receipt</option><option value="without">Without receipt</option></select></label>
   <div className="button-row"><button className="btn" onClick={()=>setFilters(defaults)}>Clear</button><button className="btn primary" onClick={()=>filterDialog.current?.close()}>Show expenses</button></div>
  </dialog>
  <dialog ref={dialog} className="work-gantt-detail" aria-label="Expense details" onClose={()=>setDraft(null)}>
   {draft&&<form onSubmit={async event=>{
    event.preventDefault();
    const values=operatingRecordSchema.safeParse(draft);
    if(!values.success){setNotice('Check the expense details.');return;}
    if(await persist(values.data)){dialog.current?.close();setNotice('Expense saved.');}
   }}>
    <header className="section-heading"><h2>{records.some(item=>item.id===draft.id)?'Edit expense':'Add expense'}</h2><button type="button" className="btn" onClick={()=>dialog.current?.close()}>Close</button></header>
    <label className="field"><span>Amount in ZAR</span><input type="number" min="0.01" required step="0.01" value={draft.amount||''} onChange={event=>setDraft({...draft,amount:Number(event.target.value)})}/></label>
    <label className="field"><span>Vendor or expense</span><input required maxLength={200} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
    <label className="field"><span>Date</span><input required type="date" value={draft.date} onChange={event=>setDraft({...draft,date:event.target.value})}/></label>
    <div className="invoice-status-chips" aria-label="Expense category">{categories.map(category=><button type="button" className="btn small" key={category} aria-pressed={(draft.category||'General')===category} onClick={()=>setDraft({...draft,category})}>{category}</button>)}</div>
    <label className="field"><span>Reviewed receipt</span><select value={draft.scanId||''} onChange={event=>{
     const scan=scans.find(item=>item.id===event.target.value);
     setDraft(scan?{...draft,scanId:scan.id,title:scan.supplier||draft.title,amount:scan.amount||draft.amount,date:scan.date||draft.date}:{...draft,scanId:undefined});
    }}><option value="">No receipt</option>{scans.filter(item=>item.reviewStatus==='reviewed').map(scan=><option key={scan.id} value={scan.id}>{scan.supplier||scan.fileName} · {formatMoney(scan.amount)}</option>)}</select></label>
    <label className="field"><span>Notes</span><textarea maxLength={4000} value={draft.body} onChange={event=>setDraft({...draft,body:event.target.value})}/></label>
    <div className="button-row"><button type="button" className="btn" onClick={()=>{dialog.current?.close();onScan()}}><Camera size={17}/> Scan a receipt</button><button type="submit" className="btn primary" disabled={busy}>Save expense</button></div>
   </form>}
  </dialog>
 </section>;
}
