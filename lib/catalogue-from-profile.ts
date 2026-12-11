import type {Workspace} from './workspace.ts';
import type {PublicProfile} from './profile-schema.ts';
import {productSchema} from './commerce.ts';
import type {WebsiteCatalogueSuggestion} from './website-profile.ts';

/** Only explicitly selected website offerings enter the private catalogue. Existing owner prices win. */
export function catalogueFromApprovedWebsite(data:Workspace,items:WebsiteCatalogueSuggestion[],source:string,uid:()=>string=()=>crypto.randomUUID(),at=new Date().toISOString()):Workspace{
 const existing=new Set(data.products.map(item=>item.name.normalize('NFKC').trim().toLocaleLowerCase()));
 const products=[...data.products];
 for(const item of items.slice(0,12)){
  const name=item.name.trim(),key=name.normalize('NFKC').toLocaleLowerCase();
  if(!key||existing.has(key)||products.length>=500)continue;
  products.push(productSchema.parse({id:uid(),name,kind:item.kind,description:item.description,price:item.price??0,
   pricingModel:item.price===undefined?'request-quote':'fixed',unit:item.kind==='service'?'service':'each',
   sourceUrl:source,sourceCheckedAt:at,bookable:false,publicVisible:false,sellInPos:false,useInDocuments:true,createdAt:at}));
  existing.add(key);
 }
 return {...data,products};
}

/** Import only document offerings the owner selected; keep the uploaded source in the private vault. */
export function catalogueFromApprovedDocument(data:Workspace,items:WebsiteCatalogueSuggestion[],fileId:string,fileName:string,uid:()=>string=()=>crypto.randomUUID(),at=new Date().toISOString()):Workspace{
 const existing=new Set(data.products.map(item=>item.name.normalize('NFKC').trim().toLocaleLowerCase()));
 const products=[...data.products];
 for(const item of items.slice(0,12)){
  const name=item.name.trim(),key=name.normalize('NFKC').toLocaleLowerCase();
  if(!key||existing.has(key)||products.length>=500)continue;
  products.push(productSchema.parse({id:uid(),name,kind:item.kind,description:item.description,price:item.price??0,
   pricingModel:item.price===undefined?'request-quote':'fixed',unit:item.kind==='service'?'service':'each',
   sourceFileId:fileId,sourceLabel:fileName,sourceCheckedAt:at,bookable:false,publicVisible:false,sellInPos:false,useInDocuments:true,createdAt:at}));
  existing.add(key);
 }
 return {...data,products};
}

/** Keep confirmed profile services usable in quotes without publishing them as bookable items. */
export function catalogueFromProfile(data:Workspace,profile:PublicProfile,uid:()=>string=()=>crypto.randomUUID(),at=new Date().toISOString()):Workspace{
 const existing=new Set(data.products.map(item=>item.name.normalize('NFKC').trim().toLocaleLowerCase()));
 const products=[...data.products];
 for(const service of profile.services){
  const name=service.title.trim(),key=name.normalize('NFKC').toLocaleLowerCase();
  if(!key||existing.has(key)||products.length>=500)continue;
  products.push(productSchema.parse({id:uid(),name,kind:'service',description:service.description,unit:'service',price:0,bookable:false,sellInPos:false,useInDocuments:true,createdAt:at}));
  existing.add(key);
 }
 return {...data,products};
}
