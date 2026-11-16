import {tenderNoticeSchema,type TenderNotice} from './tenders.ts';

type Release={ocid?:string;date?:string;tag?:string[];buyer?:{name?:string};awards?:unknown[];tender?:{id?:string;title?:string;description?:string;status?:string;eligibilityCriteria?:string;submissionMethodDetails?:string;tenderPeriod?:{startDate?:string;endDate?:string};procuringEntity?:{name?:string};documents?:{title?:string;url?:string}[]};parties?:{address?:{region?:string}}[]};
const clean=(value:unknown,max:number)=>typeof value==='string'?value.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const url=(value:unknown)=>typeof value==='string'&&/^https:\/\//i.test(value)?value.slice(0,1500):'';
const date=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():'';
export function normalizeTenderRelease(r:Release):TenderNotice|null{
 const t=r.tender;if(!r.ocid||!t)return null;
 const closesAt=date(t.tenderPeriod?.endDate),raw=[t.status,...r.tag||[]].join(' ').toLowerCase();
 const status=/cancel|withdraw/.test(raw)?'cancelled':/award|complete/.test(raw)||r.awards?.length?'awarded':/unsuccessful|closed/.test(raw)||closesAt&&Date.parse(closesAt)<=Date.now()?'closed':closesAt?'open':'unknown';
 const buyer=clean(r.buyer?.name||t.procuringEntity?.name,250);
 const region=r.parties?.find(p=>p.address?.region)?.address?.region||'';
 const province=['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','North West','Northern Cape','Western Cape'].find(p=>(region+' '+buyer).toLowerCase().includes(p.toLowerCase()))||'';
 return tenderNoticeSchema.parse({id:r.ocid.slice(0,120),reference:clean(t.title||t.id,200),title:clean(t.description||t.title,500),description:clean(t.description,6000),buyer,province,updatedAt:date(r.date),publishedAt:date(t.tenderPeriod?.startDate||r.date),closesAt,status,sourceUrl:'https://ocds-api.etenders.gov.za/api/OCDSReleases/release/'+encodeURIComponent(r.ocid),documents:(t.documents||[]).filter(d=>url(d.url)).slice(0,20).map(d=>({title:clean(d.title,250)||'Bid document',url:url(d.url)})),eligibility:clean(t.eligibilityCriteria,4000),submission:clean(t.submissionMethodDetails,4000)});
}
export type TenderFeed={checkedAt:string;windowFrom:string;scanned:number;partial:boolean;notices:TenderNotice[];error?:string;nextPage?:number;windowTo?:string};
// Only the official fixed-origin public feed is fetched; user-supplied URLs never reach fetch.
export async function scanTenderFeed(previous:TenderFeed|null,fetcher:typeof fetch=fetch,at=new Date()):Promise<TenderFeed>{
 const continuing=!!previous?.partial&&!!previous.nextPage;
 const from=continuing?previous!.windowFrom:new Date(Math.max(at.getTime()-30*86400000,previous?.checkedAt?Date.parse(previous.checkedAt)-2*86400000:0)).toISOString().slice(0,10);
 const to=continuing?previous!.windowTo!:new Date(at.getTime()+86400000).toISOString().slice(0,10);
 const map=new Map((previous?.notices||[]).map(n=>[n.id,n]));
 const seen=new Set<string>();let scanned=continuing?previous!.scanned:0,partial=false,scanError='',page=continuing?previous!.nextPage!:1;
 for(let count=0;count<4;count++,page++){
  const endpoint=new URL('https://ocds-api.etenders.gov.za/api/OCDSReleases');
  endpoint.search=new URLSearchParams({PageNumber:String(page),PageSize:'200',dateFrom:from,dateTo:to}).toString();
  try{
  const response=await fetcher(endpoint.toString(),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw Error('The official eTender feed is unavailable. Your saved applications are unchanged.');
  const body=await response.text();if(body.length>12000000)throw Error('The official feed response is too large. Try again later.');
  const data=JSON.parse(body) as {releases?:Release[];links?:{next?:string}};
  if(!Array.isArray(data.releases))throw Error('The official feed returned an unexpected format.');
  scanned+=data.releases.length;
  for(const release of data.releases){if(!release.ocid||seen.has(release.ocid))continue;seen.add(release.ocid);const notice=normalizeTenderRelease(release);if(notice&&(!map.has(notice.id)||(notice.updatedAt||'')>=(map.get(notice.id)!.updatedAt||'')))map.set(notice.id,notice);}
  partial=!!data.links?.next;
  if(!partial){page++;break;}
  }catch(error){if(!seen.size)throw error;partial=true;scanError='The official feed paused before this scan finished. Continue the scan to retry the remaining pages.';break;}
 }
 return {error:scanError||undefined,checkedAt:at.toISOString(),windowFrom:from,windowTo:to,scanned,partial,nextPage:partial?page:undefined,notices:[...map.values()].filter(n=>!n.closesAt||Date.parse(n.closesAt)>at.getTime()-7*86400000).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,6000)};
}
