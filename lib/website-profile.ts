import type { PublicProfile } from './profile-schema';

export type WebsiteCatalogueSuggestion = {name:string;description:string;kind:'service'|'product';price?:number};
export type WebsiteSuggestions = Partial<Pick<PublicProfile,'name'|'tagline'|'bio'|'location'|'email'|'phone'|'social'|'services'|'logo'|'cover'|'primary'>> & {catalogue?:WebsiteCatalogueSuggestion[]};
export type WebsiteProfilePreview = { source: string; suggestions: WebsiteSuggestions };
export function websiteLogoSource(scripts:string[]){
 for(const source of scripts)try{
  const root=JSON.parse(source) as Record<string,unknown>;
  const entries=[root,...(Array.isArray(root['@graph'])?root['@graph']:[])];
  for(const entry of entries){if(!entry||typeof entry!=='object')continue;const logo=(entry as Record<string,unknown>).logo;
   if(typeof logo==='string')return logo;
   if(logo&&typeof logo==='object'){const url=(logo as Record<string,unknown>).url;if(typeof url==='string')return url;}
  }
 }catch{/* Ignore broken structured data. */}
 return '';
}

export function publicWebsiteUrl(value: string): URL {
 const url = new URL(/^https?:\/\//i.test(value.trim())?value.trim():'https://'+value.trim());
 const host = url.hostname.toLowerCase();
 if (url.protocol !== 'https:' || url.username || url.password || url.port || url.href.length>1000
   || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host)
   || /(?:^|\.)(localhost|local|internal|lan|test|invalid|example|onion|home|corp|arpa)$/.test(host)) {
  throw Error('Enter a public HTTPS business website.');
 }
 url.hash = '';
 url.search = '';
 return url;
}

export function publicDnsAddress(value: string) {
 if (value.includes(':')) {
  const [first,second]=value.split(':');
  return /^[23][0-9a-f]{3}$/i.test(first)&&!['2002','3fff'].includes(first.toLowerCase())
   &&!(first==='2001'&&(!second||parseInt(second,16)<512||second.toLowerCase()==='db8'));
 }
 const elements=value.split('.');
 if(elements.length!==4||elements.some(part=>!/^\d{1,3}$/.test(part)||Number(part)>255))return false;
 const [a,b,c]=elements.map(Number);
 return a>0&&a<224&&a!==10&&a!==127&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)
  &&!(a===192&&(b===168||b===0||b===88&&c===99))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);
}

export function websiteSuggestions(meta: Record<string,string>, title: string, heading: string, scripts: string[]): WebsiteSuggestions {
 type RecordData = Record<string,unknown>;
 const clean = (value:unknown,limit:number) => typeof value==='string'?value.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,limit):'';
 const objects: RecordData[]=[];
 function visit(value:unknown,depth=0) {
  if(!value||depth>4||objects.length>=40)return;
  if(Array.isArray(value)){value.slice(0,40).forEach(item=>visit(item,depth+1));return}
  if(typeof value!=='object')return;
  const item=value as RecordData;
  objects.push(item);visit(item['@graph'],depth+1);visit(item.publisher,depth+1);
 }
 for(const source of scripts)try{visit(JSON.parse(source));}catch{ /* Broken structured metadata is skipped. */ }
 const types = /(?:Organization|LocalBusiness|Corporation|Restaurant|Store|Salon|ProfessionalService|Dentist|Physician|Hotel|Agency|Contractor|LegalService|AccountingService)$/i;
 const business=objects.find(item=>[item['@type']].flat().some(type=>typeof type==='string'&&types.test(type)))||{};
 const structuredAddress=business.address&&typeof business.address==='object'&&!Array.isArray(business.address)?business.address as RecordData:{};
 const location=[structuredAddress.addressLocality,structuredAddress.addressRegion].map(value=>clean(value,90)).filter(Boolean).join(', ');
 const social={facebook:'',instagram:'',linkedin:'',youtube:''};
 const socialHosts={facebook:['facebook.com','www.facebook.com','m.facebook.com'],instagram:['instagram.com','www.instagram.com'],linkedin:['linkedin.com','www.linkedin.com'],youtube:['youtube.com','www.youtube.com']};
 for(const source of [business.sameAs].flat()) {
  if(typeof source!=='string'||source.length>200||!source.startsWith('https://'))continue;
  try{
   const url=new URL(source);
   if(url.username||url.password||url.port||url.pathname==='/')continue;
   for(const key of Object.keys(social) as (keyof typeof social)[])if(socialHosts[key].includes(url.hostname))social[key]=url.origin+url.pathname;
  }catch{ /* Ignore malformed social links. */ }
 }
 const name=clean(business.name||meta['og:site_name']||title,120);
 const tagline=clean(business.slogan||heading,160);
 const bio=clean(business.description||meta.description||meta['og:description']||meta['twitter:description'],4000);
 const email=clean(business.email,160).replace(/^mailto:/i,'');
 const phone=clean(business.telephone,50);
 const serviceNames:string[]=[];
 const catalogue:WebsiteCatalogueSuggestion[]=[];
 const primary=/^#[0-9a-fA-F]{6}$/.test(meta['theme-color']||'')?meta['theme-color']:'';
 function collectServices(value:unknown,depth=0,inheritedOffer?:RecordData){
  if(!value||depth>5||serviceNames.length>=12)return;
  if(Array.isArray(value)){value.forEach(item=>collectServices(item,depth+1,inheritedOffer));return}
  if(typeof value!=='object')return;
  const item=value as RecordData;
  const type=[item['@type']].flat().join(' ');
  const offered=item.itemOffered&&typeof item.itemOffered==='object'?(item.itemOffered as RecordData).name:'';
  const name=clean(item.name||offered,120);
  if(/Service|Product/i.test(type)&&name&&!serviceNames.some(existing=>existing.toLowerCase()===name.toLowerCase()))serviceNames.push(name);
  if(/Service|Product/i.test(type)&&name&&!catalogue.some(existing=>existing.name.toLowerCase()===name.toLowerCase())){
   const offer=[item.offers].flat().find(value=>value&&typeof value==='object') as RecordData|undefined;
   const rawPrice=offer?.price ?? inheritedOffer?.price ?? item.price;
   const currency=clean(offer?.priceCurrency ?? inheritedOffer?.priceCurrency ?? item.priceCurrency,10).toUpperCase();
   const priceText=typeof rawPrice==='string'?rawPrice.trim():'';
   const priceValue=typeof rawPrice==='number'?rawPrice:Number(priceText.replace(/^R\s*/i,'').replace(/\s/g,''));
   const price=(currency==='ZAR'||/^R\s*\d/i.test(priceText))&&Number.isFinite(priceValue)&&priceValue>=0&&priceValue<=1e9?priceValue:undefined;
   catalogue.push({name,description:clean(item.description,500),kind:/Product/i.test(type)?'product':'service',...(price!==undefined?{price}:{})});
  }
  for(const key of ['hasOfferCatalog','itemListElement','itemOffered','makesOffer','hasOffer','offers','service'])collectServices(item[key],depth+1,/Offer/i.test(type)?item:inheritedOffer);
 }
 collectServices(business);
 return {
  ...(name?{name}:{}),...(tagline&&tagline!==name?{tagline}:{}),...(bio?{bio}:{}),...(location?{location}:{}),
  ...(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?{email}:{}),...(phone?{phone}:{}),
  ...(Object.values(social).some(Boolean)?{social}:{}),
  ...(primary?{primary}:{}),
  ...(serviceNames.length?{services:serviceNames.map(title=>({title,description:''}))}:{}),
  ...(catalogue.length?{catalogue:catalogue.slice(0,12)}:{}),
 };
}
