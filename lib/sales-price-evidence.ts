import type {Workspace} from './workspace.ts';

export type PriceEvidence={name:string;unit:string;priceZAR:number;vat:'inherit'|'zero'|'exempt';source:string;date:string};
const key=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const cents=(value:number)=>Math.round(value*100)/100;

/** Only the owner's saved amounts can become prices in an AI-assisted document. */
export function collectPriceEvidence(data:Workspace):PriceEvidence[]{
 const found=new Map<string,PriceEvidence>();
 const add=(item:PriceEvidence)=>{const id=key(item.name);if(id&&item.priceZAR>0&&Number.isFinite(item.priceZAR)&&!found.has(id))found.set(id,{...item,priceZAR:cents(item.priceZAR)});};
 for(const product of data.products.filter(item=>item.active&&item.useInDocuments!==false&&!item.customerIds?.length))add({name:product.name,unit:product.unit||'each',priceZAR:product.price,vat:'inherit',source:'Products & Services catalogue',date:product.createdAt.slice(0,10)});
 for(const item of data.salesItems||[])add({name:item.description,unit:item.unit||'each',priceZAR:item.rate,vat:item.taxTreatment||'inherit',source:'Saved sales item',date:''});
 const documents=[...data.quotes.filter(item=>item.status==='accepted'),...data.invoices.filter(item=>item.status==='sent'||item.status==='paid')].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 for(const document of documents)for(const item of document.lines)add({name:item.description,unit:item.unit||'each',priceZAR:item.rate,vat:item.taxTreatment||'inherit',source:(document.status==='accepted'?'Accepted quote ':'Invoice ')+document.number,date:document.createdAt.slice(0,10)});
 return [...found.values()].slice(0,40);
}

/** Replace model-generated prices with exact saved evidence; unknown prices stay blank. */
export function groundSalesDraftItems(raw:string,evidence:PriceEvidence[]){
 const prices=new Map(evidence.map(item=>[key(item.name),item]));
 return raw.split(/\r?\n/).map(line=>{
  const parts=line.replace(/^\s*(?:[-•*]|\d+[.)])\s*/u,'').split('|').map(value=>value.trim());
  const name=(parts[0]||'').slice(0,300).replaceAll('|','');if(!name)return '';
  const detail=(parts[1]||'').slice(0,1800).replaceAll('|','');
  const proposed=Number(parts[2]);const quantity=Number.isFinite(proposed)&&proposed>0&&proposed<=100000?cents(proposed):1;
  const item=prices.get(key(name));const unit=item?.unit||'each';
  const price=item?item.priceZAR.toFixed(2):'';
  const total=item?cents(quantity*item.priceZAR).toFixed(2):'';
  const source=item?[item.source,item.date].filter(Boolean).join(' · '):'Price needed';
  return [name,detail,quantity,unit,price,item?.vat||'inherit',total,source].join(' | ');
 }).filter(Boolean).slice(0,30).join('\n');
}
