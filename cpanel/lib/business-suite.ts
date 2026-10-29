import { z } from 'zod';
const short=z.string().max(200), long=z.string().max(4000);
export const invoiceDetailsSchema=z.object({
 template:z.enum(['classic','modern','minimal']).default('modern'),logoPosition:z.enum(['left','right']).default('left'),
 colour:z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#064b2c'),font:z.enum(['sans','serif']).default('sans'),
 terms:long.default('Payment is due within 14 days. Please use the invoice number as your payment reference.'),bank:long.default(''),footer:short.default('Thank you for your business.'),reference:short.default(''),
 discount:z.number().min(0).max(100).default(0),taxRate:z.number().min(0).max(100).default(0),
 payments:z.array(z.object({id:short,amount:z.number().positive().max(1e12),date:short,reference:short})).max(100).default([]),
 events:z.array(z.object({at:short,message:short})).max(200).default([]),
 reviewUrl:z.union([z.literal(''),z.string().url().max(1000).refine(v=>/^https?:\/\//.test(v))]).default(''),issuedAt:short.default(''),voided:z.boolean().default(false)
});
export type InvoiceDetails=z.infer<typeof invoiceDetailsSchema>;
export const deliverySchema=z.object({
 id:short,title:short,brief:long,lead:short,due:short,nextUpdate:short,waiting:z.enum(['sima','client','approval','complete']),
 team:z.array(z.object({name:short,role:short})).max(30),
 milestones:z.array(z.object({id:short,title:short,start:short,due:short,owner:short,done:z.boolean()})).max(50),
 messages:z.array(z.object({id:short,author:short,body:long,at:short,internal:z.boolean().default(false)})).max(200),
 proofs:z.array(z.object({id:short,title:short,version:z.number().int().positive(),url:z.string().max(1000),status:z.enum(['pending','changes','approved']),feedback:long,reviewer:short,reviewedAt:short})).max(100),
 changes:z.array(z.object({id:short,description:long,at:short,status:z.enum(['requested','reviewing','agreed']),impact:long})).max(50),
 charges:z.array(z.object({id:short,title:short,amount:z.number().min(0),status:z.enum(['quoted','invoiced','paid'])})).max(50)
});
export type Delivery=z.infer<typeof deliverySchema>;
function fraction(value:number){
 if(!Number.isFinite(value)||value<0)throw Error('Invalid monetary value.');
 const [mantissa,exponent='0']=String(value).split('e');const [whole,decimal='']=mantissa.split('.');
 const scale=decimal.length-Number(exponent),digits=BigInt(whole+decimal);
 return scale>=0?{n:digits,d:BigInt(10)**BigInt(scale)}:{n:digits*BigInt(10)**BigInt(-scale),d:BigInt(1)};
}
function multiplyRounded(a:number,b:number,scale:number){const x=fraction(a),y=fraction(b),n=x.n*y.n*BigInt(scale),d=x.d*y.d;return Number((n*BigInt(2)+d)/(d*BigInt(2)));}
export function invoiceAmounts(lines:{quantity:number,rate:number}[], details?:Partial<InvoiceDetails>){
 const subtotalCents=lines.reduce((n,l)=>n+multiplyRounded(l.quantity,l.rate,100),0);
 const discountCents=multiplyRounded(subtotalCents/100,details?.discount||0,1);
 const taxCents=multiplyRounded((subtotalCents-discountCents)/100,details?.taxRate||0,1);
 const totalCents=subtotalCents-discountCents+taxCents;
 const paidCents=(details?.payments||[]).reduce((n,p)=>n+multiplyRounded(p.amount,1,100),0);
 return {subtotal:subtotalCents/100,discount:discountCents/100,tax:taxCents/100,total:totalCents/100,paid:paidCents/100,balance:Math.max(0,totalCents-paidCents)/100};
}
export function invoiceState(invoice:{status:string,dueDate:string,lines:{quantity:number,rate:number}[],details?:InvoiceDetails}){
 if(invoice.details?.voided)return 'void';
 if(invoice.status==='paid')return 'paid';
 if(invoice.status==='draft')return 'draft';
 const a=invoiceAmounts(invoice.lines,invoice.details);
 if(a.balance===0)return 'paid';
 if(invoice.dueDate&&invoice.dueDate<new Date().toISOString().slice(0,10))return 'overdue';
 return a.paid>0?'partially paid':'issued';
}
