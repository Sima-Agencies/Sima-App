import {z} from 'zod';

export const taxTypes=['company_income','individual_income','vat','paye','provisional','turnover'] as const;
export const taxTypeLabels:Record<(typeof taxTypes)[number],string>={
 company_income:'Company income tax · ITR14',
 individual_income:'Business income on individual return · ITR12',
 vat:'VAT · VAT201',
 paye:'Employer declaration · EMP201',
 provisional:'Provisional tax · IRP6',
 turnover:'Turnover tax'
};
export const taxProfileSchema=z.object({
 structure:z.enum(['unspecified','company','sole_proprietor','partnership','non_profit','other']).default('unspecified'),
 yearEndMonth:z.union([z.literal(''),z.string().regex(/^(0[1-9]|1[0-2])$/)]).default(''),
 registeredTypes:z.array(z.enum(taxTypes)).max(taxTypes.length).default([]),
 updatedAt:z.string().max(40).default('')
});
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value,'Enter a real calendar date.');
export const taxFilingSchema=z.object({
 id:z.string().min(1).max(100),
 type:z.enum(taxTypes),
 periodStart:date,
 periodEnd:date,
 dueDate:z.union([z.literal(''),date]).default(''),
 status:z.enum(['planned','preparing','ready_for_review','filed']).default('planned'),
 submittedAt:z.union([z.literal(''),date]).default(''),
 confirmationRef:z.string().trim().max(120).default(''),
 evidenceFileId:z.string().max(100).default(''),
 notes:z.string().max(2000).default(''),
 createdAt:z.string().max(40),
 updatedAt:z.string().max(40)
}).refine(value=>value.periodStart<=value.periodEnd,{message:'End the period after it starts.'})
 .refine(value=>value.status!=='filed'||!!(value.submittedAt&&value.confirmationRef),{message:'Record the SARS confirmation and submission date.'});

export type TaxProfile=z.infer<typeof taxProfileSchema>;
export type TaxFiling=z.infer<typeof taxFilingSchema>;

export function taxPeriodSummary(data:{invoices:{createdAt:string,status:string,details?:{voided?:boolean,payments?:{amount:number,date:string}[]},lines:{quantity:number,rate:number}[]}[],posSales:{createdAt:string,paidAt:string,paymentStatus:string,items:{total:number}[]}[],operatingRecords?:{kind:string,status:string,date:string,amount:number}[]},start:string,end:string){
 const inPeriod=(value:string)=>value.slice(0,10)>=start&&value.slice(0,10)<=end;
 const invoices=data.invoices.filter(i=>i.status!=='draft'&&!i.details?.voided&&inPeriod(i.createdAt));
 const payments=data.invoices.filter(i=>!i.details?.voided).flatMap(i=>i.details?.payments||[]).filter(p=>inPeriod(p.date));
 const counterSales=data.posSales.filter(s=>s.paymentStatus==='received'&&inPeriod(s.paidAt||s.createdAt));
 const income=(data.operatingRecords||[]).filter(r=>r.kind==='income'&&r.status==='completed'&&inPeriod(r.date));
 const expenses=(data.operatingRecords||[]).filter(r=>r.kind==='expense'&&r.status==='completed'&&inPeriod(r.date));
 return {invoiceCount:invoices.length,paymentCount:payments.length+counterSales.length+income.length,
  recordedReceipts:payments.reduce((n,p)=>n+p.amount,0)+counterSales.reduce((n,s)=>n+s.items.reduce((a,item)=>a+item.total,0),0)+income.reduce((n,r)=>n+r.amount,0),
  expenseCount:expenses.length,recordedExpenses:expenses.reduce((n,r)=>n+r.amount,0)};
}
