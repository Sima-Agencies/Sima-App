'use client';
import {useState,type FormEvent} from 'react';
import {cashPlanningSchema,type CashPlanning} from '../lib/cash-planning';
import type {Workspace} from '../lib/workspace';

export function CashPlanningSettings({data,save,readOnly}:{data:Workspace;save:(data:Workspace)=>Promise<boolean>;readOnly:boolean}){
 const plan=data.cashPlanning;
 const [opening,setOpening]=useState(plan?.opening?String(plan.opening.amount):'');
 const [date,setDate]=useState(plan?.opening?.date||new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'}));
 const [recurring,setRecurring]=useState<CashPlanning['recurring']>(plan?.recurring||[]);
 const [status,setStatus]=useState('');
 const [saving,setSaving]=useState(false);
 function update(id:string,patch:Partial<CashPlanning['recurring'][number]>) {
  setRecurring(items=>items.map(item=>item.id===id?{...item,...patch}:item));
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(readOnly||saving)return;
  const next=cashPlanningSchema.safeParse({opening:opening===''?undefined:{date,amount:Number(opening)},recurring});
  if(!next.success){setStatus('Enter a valid opening balance and a name and amount for each recurring outgoing.');return;}
  setSaving(true);
  try{setStatus(await save({...data,cashPlanning:next.data})?'Cash planning saved.':'Could not save cash planning. Try again.');}
  finally{setSaving(false)}
 }
 return <form className="panel form-panel" onSubmit={submit}>
  <h1>Cash planning</h1>
  <p>Enter your opening balance and monthly commitments. Leave the balance blank to see a movement estimate.</p>
  <fieldset disabled={readOnly||saving}>
   <div className="form-grid">
    <label className="field"><span>Opening balance in ZAR</span><input type="number" step="0.01" value={opening} onChange={event=>setOpening(event.target.value)}/></label>
    <label className="field"><span>Opening balance date</span><input type="date" value={date} required={opening!==''} onChange={event=>setDate(event.target.value)}/></label>
   </div>
   <h2>Monthly commitments</h2>
   {recurring.map(item=><div key={item.id} className="form-grid">
    <label className="field"><span>Name</span><input maxLength={100} required value={item.name} onChange={event=>update(item.id,{name:event.target.value})}/></label>
    <label className="field"><span>Type</span><select value={item.kind} onChange={event=>update(item.id,{kind:event.target.value==='salary'?'salary':'expense'})}><option value="expense">Expense</option><option value="salary">Salary</option></select></label>
    <label className="field"><span>Amount in ZAR</span><input type="number" step="0.01" min="0.01" required value={item.amount||''} onChange={event=>update(item.id,{amount:Number(event.target.value)})}/></label>
    <label className="field"><span>Day of the month</span><input type="number" min="1" max="31" required value={item.day} onChange={event=>update(item.id,{day:Number(event.target.value)})}/></label>
    <button className="btn" type="button" onClick={()=>setRecurring(items=>items.filter(row=>row.id!==item.id))}>Remove {item.name||'commitment'}</button>
   </div>)}
   <div className="button-row">
    <button type="button" className="btn" disabled={recurring.length>=40} onClick={()=>setRecurring(items=>[...items,{id:crypto.randomUUID(),name:'',kind:'expense',amount:0,day:1}])}>Add recurring outgoing</button>
    <button className="btn primary" type="submit">{saving?'Saving…':'Save cash planning'}</button>
   </div>
  </fieldset>
  {status&&<p role="status">{status}</p>}
 </form>;
}
