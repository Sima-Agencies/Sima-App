import {z} from 'zod';
import {stockOnHand,stockTracked,type Product,type StockMovement} from './commerce.ts';

const id=z.string().min(1).max(100);
const brief=z.string().trim().max(2000);
export const posSaleSchema=z.object({id,number:z.string().max(40),createdAt:z.string().max(40),customerId:z.string().max(100).default(''),items:z.array(z.object({productId:id,name:z.string().max(160),sku:z.string().max(80),quantity:z.number().positive().max(100000),unitPrice:z.number().min(0).max(1e9),total:z.number().min(0).max(1e12)})).min(1).max(40),paymentMethod:z.enum(['cash','card','transfer','other']),paymentStatus:z.enum(['received','pending']),paidAt:z.string().max(40).default(''),note:brief.default('')});
export const signedDocumentSchema=z.object({id,fileId:id,fileName:z.string().max(160),fileSha256:z.string().regex(/^[a-f0-9]{64}$/),signatory:z.string().trim().min(2).max(160),statement:z.string().trim().min(5).max(500),signatureImage:z.string().max(25000).regex(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/).or(z.literal('')).default(''),signedAt:z.string().max(40),businessName:z.string().max(120)});
export const mailBriefSchema=z.object({id,subject:z.string().trim().min(1).max(200),sender:z.string().max(200),receivedAt:z.string().max(40),summary:brief.refine(Boolean),nextAction:brief.default(''),savedAt:z.string().max(40),contactId:z.string().max(100).default('')});
export const campaignSchema=z.object({id,name:z.string().trim().min(1).max(160),channel:z.enum(['email','whatsapp','social']),subject:z.string().max(200),message:z.string().trim().min(1).max(4000),contactIds:z.array(id).max(100),scheduledFor:z.string().max(40).default(''),status:z.enum(['draft','ready','shared_manually']),createdAt:z.string().max(40),sharedAt:z.string().max(40).default('')});
export type PosSale=z.infer<typeof posSaleSchema>;
export type SignedDocument=z.infer<typeof signedDocumentSchema>;
export type MailBrief=z.infer<typeof mailBriefSchema>;
export type Campaign=z.infer<typeof campaignSchema>;

export function checkoutItems(cart:{productId:string,quantity:number}[],products:Product[],movements:StockMovement[]){
 if(!cart.length||cart.length>40)throw Error('Add between 1 and 40 items.');
 const seen=new Set<string>();
 return cart.map(row=>{if(seen.has(row.productId))throw Error('An item appears twice in this sale.');seen.add(row.productId);const product=products.find(p=>p.id===row.productId&&p.active);if(!product)throw Error('Choose an active catalogue item.');if(!Number.isFinite(row.quantity)||row.quantity<=0||row.quantity>100000)throw Error('Enter a valid quantity.');const tracked=stockTracked(product,movements);if(tracked&&stockOnHand(product,movements)<row.quantity)throw Error('Not enough stock for '+product.name+'.');return {productId:product.id,name:product.name,sku:product.sku,quantity:row.quantity,unitPrice:product.price,total:Math.round(row.quantity*product.price*100)/100,tracked};});
}

export function summariseImportedEmail(raw:string){
 const source=raw.slice(0,30000).replace(/\r\n/g,'\n');const boundary=source.indexOf('\n\n');const head=boundary>=0?source.slice(0,boundary):'';const hasHeaders=/^(from|to|date|subject):/im.test(head);const header=(name:string)=>hasHeaders?new RegExp('^'+name+':\\s*(.*)$','im').exec(head)?.[1]?.trim()||'':'';
 const body=(hasHeaders?source.slice(boundary+2):source).replace(/<[^>]*>/g,' ').replace(/=\n/g,'').replace(/\s+/g,' ').trim();
 const sentences=(body.match(/[^.!?]+[.!?]?/g)||[]).map(x=>x.trim()).filter(Boolean);
 const key=sentences.filter(x=>/please|action|due|deadline|meeting|invoice|quotation|payment|reply|confirm|attach|submit/i.test(x));
 return {subject:header('Subject')||'Email summary',sender:header('From'),receivedAt:header('Date'),summary:(key.length?key:sentences).slice(0,3).join(' ').slice(0,2000)||'No readable message text found. Review and enter a summary.',nextAction:key[0]?.slice(0,500)||''};
}
