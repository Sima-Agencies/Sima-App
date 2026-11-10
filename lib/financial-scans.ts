import {z} from 'zod';

export const financialScanSchema=z.object({
 id:z.string().max(100),
 kind:z.enum(['supplier-invoice','expense-receipt','proof-of-payment']),
 fileId:z.string().max(100),
 fileName:z.string().max(160),
 supplier:z.string().max(160).default(''),
 reference:z.string().max(100).default(''),
 amount:z.number().finite().min(0).max(1e12).default(0),
 date:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).default(''),
 invoiceId:z.string().max(100).default(''),
 notes:z.string().max(1000).default(''),
 reviewStatus:z.enum(['needs-review','reviewed']).default('needs-review'),
 createdAt:z.string().max(40),
 reviewedAt:z.string().max(40).default('')
});
export type FinancialScan=z.infer<typeof financialScanSchema>;

export function proofConsistency(scan:FinancialScan,invoice:{number:string}|undefined,total:number){
 if(scan.kind!=='proof-of-payment'||!invoice)return {status:'unlinked' as const,checks:[] as string[]};
 const checks:string[]=[];
 if(scan.amount<=0)checks.push('Enter the amount shown on the proof.');
 if(scan.amount>total+0.005)checks.push('The amount exceeds this invoice total.');
 if(!scan.reference)checks.push('Confirm the payment reference.');
 if(scan.reference&&scan.reference.toLowerCase()!==invoice.number.toLowerCase())checks.push('The reference differs from the invoice number; confirm the payment reference.');
 if(!scan.date)checks.push('Confirm the transaction date.');
 return {status:checks.length?'review' as const:'consistent' as const,checks};
}
