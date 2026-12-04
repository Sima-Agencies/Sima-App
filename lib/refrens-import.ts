import {invoiceAmounts,invoiceDetailsSchema} from './business-suite';
import {workspaceSchema,type Workspace,type Line} from './workspace';

type Row=Record<string,string>;
export type RefrensImportResult={workspace:Workspace;added:{customers:number;invoices:number;quotations:number;products:number};warnings:string[]};

export function csvRows(source:string):Row[]{
 if(source.length>2_000_000)throw Error('Each CSV must be smaller than 2 MB.');
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;
 for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&source[i+1]==='\n')i++;row.push(cell);if(row.some(value=>value.trim()))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('A CSV has an unclosed quoted field.');row.push(cell);if(row.some(value=>value.trim()))rows.push(row);
 const [head,...body]=rows;if(!head?.length)throw Error('The CSV is empty.');
 const headers=head.map((value,index)=>index===0?value.replace(/^\uFEFF/,'').trim():value.trim());
 return body.map((values,index)=>{if(values.length!==headers.length)throw Error('CSV row '+(index+2)+' has '+values.length+' cells; expected '+headers.length+'.');return Object.fromEntries(headers.map((key,i)=>[key,values[i]||'']));});
}
const clean=(value:string='',max=2000)=>value.trim().slice(0,max);
const number=(value:string='')=>{const result=Number(value.replace(/,/g,''));return Number.isFinite(result)?result:0};
const date=(value:string='')=>{const match=value.match(/^(\d{2})-(\d{2})-(\d{4})$/);return match?`${match[3]}-${match[2]}-${match[1]}`:value.slice(0,10)};
const key=(value:string='')=>value.trim().toLocaleLowerCase('en-ZA').replace(/\s+/g,' ');
const terms=(value:string='')=>{try{const parsed=JSON.parse(value);return Array.isArray(parsed)?parsed.map(String).join('\n'):clean(value,4000)}catch{return clean(value,4000)}};
const uid=()=>crypto.randomUUID();

export function importRefrensRecords(current:Workspace,clientsCsv:string,invoicesCsv:string,quotesCsv:string):RefrensImportResult{
 const clients=csvRows(clientsCsv),invoiceRows=csvRows(invoicesCsv),quoteRows=csvRows(quotesCsv);
 if(!clients.length||!invoiceRows.length||!quoteRows.length)throw Error('Choose all three populated exports.');
 if(!('Unique Key' in clients[0])||!('invoiceNumber' in invoiceRows[0])||!('invoiceNumber' in quoteRows[0]))throw Error('These files do not match the supplied clients, invoices and quotations exports.');
 const next=structuredClone(current),warnings:string[]=[],added={customers:0,invoices:0,quotations:0,products:0};
 const byName=new Map(next.contacts.map(contact=>[key(contact.company||contact.name),contact]));
 function customer(name:string,email:string,phone:string,address=''){
  const label=clean(name,160);if(!label)throw Error('A document has no customer name.');
  const match=byName.get(key(label));if(match)return match;
  if(next.contacts.length>=500)throw Error('Customer limit reached.');
  const contact={id:uid(),name:label.slice(0,120),company:label,email:clean(email,160),phone:clean(phone,60),address:clean(address,350)};
  next.contacts.push(contact);byName.set(key(label),contact);added.customers++;return contact;
 }
 for(const row of clients){const label=row.Name||'';if(label)customer(label,row.Email||'',row.Phone||'',[row.Street,row.City,row.State,row.PostalCode,row.Country].filter(Boolean).join(', '));}
 const catalog=new Map(next.products.map(product=>[key(product.name),product]));
 function documents(rows:Row[],kind:'invoice'|'quote'){
  const grouped=new Map<string,Row[]>();
  for(const row of rows){const id=clean(row.invoiceNumber,40);if(!id)throw Error('A document number is missing.');const group=grouped.get(id)||[];group.push(row);grouped.set(id,group);}
  for(const [docNumber,group] of grouped){
   if(kind==='invoice'&&next.invoices.some(item=>item.number===docNumber)||kind==='quote'&&next.quotes.some(item=>item.number===docNumber))continue;
   const first=group[0],contact=customer(first.clientName,first.clientEmail,first.clientPhone,[first.clientStreet,first.clientCity,first.clientState,first.clientPincode,first.clientCountry].filter(Boolean).join(', '));
   const lines:Line[]=group.map(row=>{
    const name=clean(row.lineItem||row.description||'Item',300),detail=clean(row.description||'',1800),sourceQuantity=numberValue(row.quantity)||1,quantity=sourceQuantity>100000?1:sourceQuantity,rate=sourceQuantity>100000?number(row.amount):number(row.rate),gross=quantity*rate,sourceAmount=number(row.amount),discountPercent=sourceQuantity>100000?0:gross>0&&sourceAmount>=0&&sourceAmount<gross?Math.max(0,Math.min(100,(gross-sourceAmount)/gross*100)):Math.max(0,Math.min(100,number(row.itemLevelPercent)));
    if(sourceQuantity>100000)warnings.push(`Large quantity on ${row.invoiceNumber} was represented as one line at the source amount. Original quantity: ${sourceQuantity}.`);
    const known=catalog.get(key(name));
    if(known){known.customerIds=Array.from(new Set([...(known.customerIds||[]),contact.id]));}
    else if(next.products.length<500){const product={id:uid(),name:name.slice(0,160),sku:clean(row.sku,80),description:clean(detail,1000),unit:clean(row.unit,40)||'each',cost:0,price:rate,openingStock:0,reorderAt:0,supplierId:'',customerIds:[contact.id],active:true,createdAt:new Date().toISOString()};next.products.push(product);catalog.set(key(name),product);added.products++;}
    return {description:name,detail,quantity,rate,discountPercent,unit:clean(row.unit,45)||undefined,taxTreatment:number(row.taxRate)===0?'zero':undefined};
   });
   const gross=invoiceAmounts(lines).total,sourceDiscount=number(first.discountOnTotal),discount=gross>0?Math.min(100,Math.max(0,sourceDiscount/gross*100)):0;
   const taxRate=Math.max(0,Math.min(100,...group.map(row=>number(row.taxRate))));
   if(taxRate>0)for(let i=0;i<lines.length;i++)if(number(group[i].taxRate)>0)lines[i].taxTreatment='inherit';
   const base=invoiceDetailsSchema.parse({...next.invoiceTemplate,colour:next.brand.primary,terms:terms(first.terms),bank:next.businessDetails?.banking||next.invoiceTemplate?.bank||'',discount,taxRate,issuedAt:date(first.voucherDate),events:[]});
   const expectedDue=number(first.dueAmount),expectedPaid=number(first.paidAmount),calculated=invoiceAmounts(lines,base).total;
   if(Math.abs(calculated-(expectedDue+expectedPaid))>1)warnings.push(`${docNumber}: calculated ${calculated.toFixed(2)}; export due plus paid ${(expectedDue+expectedPaid).toFixed(2)}. Review before relying on totals.`);
   const title=clean(first.voucherTitle||first.subTitle||group[0].lineItem||`${kind==='invoice'?'Invoice':'Quotation'} ${docNumber}`,200);
   // The current logo may be a base64 image. Repeating it across hundreds of
   // historical document snapshots makes the workspace request exceed its
   // bounded save size. The bundled SIMA logo is a stable public asset.
   const brand={...next.brand,logo:next.brand.logo.startsWith('data:image/')?'/assets/sima-logo.png':next.brand.logo};const createdAt=date(first.voucherDate)+'T12:00:00.000Z';
   if(kind==='invoice'){
    if(next.invoices.length>=500)throw Error('Invoice limit reached.');
    const paid=Math.min(Math.max(0,expectedPaid),calculated);
    const details=invoiceDetailsSchema.parse({...base,payments:paid>0?[{id:uid(),amount:paid,date:date(first.paymentDate)||date(first.voucherDate),reference:'Imported payment amount from Refrens'}]:[],events:[{at:createdAt,message:'Imported from Refrens. Original status: '+first.status+'. Original paid: R '+expectedPaid.toFixed(2)+'. Original due: R '+expectedDue.toFixed(2)+'.'}]});
    const fullyPaid=first.status==='PAID'&&invoiceAmounts(lines,details).balance===0;
    if(first.status==='PAID'&&!fullyPaid)warnings.push(`${docNumber}: source marks paid, but paid amount does not equal the reconstructed invoice total. Review before marking paid here.`);
    next.invoices.push({id:uid(),jobId:'',quoteId:'',customerId:contact.id,number:docNumber,title,lines,notes:clean(first.notes,2000),status:fullyPaid?'paid':'sent',dueDate:date(first.dueDate),paidAt:fullyPaid?date(first.paymentDate)||date(first.voucherDate):'',createdAt,customerSnapshot:{...contact},brand,details});added.invoices++;
   }else{
    if(next.quotes.length>=500)throw Error('Quotation limit reached.');
    next.quotes.push({id:uid(),documentType:'quotation',customerId:contact.id,number:docNumber,title,lines,notes:clean(first.notes,2000),status:'sent',createdAt,validUntil:date(first.dueDate),customerSnapshot:{...contact},brand,details:base});added.quotations++;
   }
  }
 }
 documents(invoiceRows,'invoice');documents(quoteRows,'quote');
 const parsed=workspaceSchema.safeParse(next);if(!parsed.success)throw Error('Import validation failed: '+parsed.error.issues.slice(0,3).map(issue=>issue.path.join('.')+' '+issue.message).join('; '));
 return {workspace:parsed.data,added,warnings};
}
function numberValue(value:string=''){return number(value)>0?number(value):0}
