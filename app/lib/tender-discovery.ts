import {env} from 'cloudflare:workers';
import {buyerSources} from './buyer-sources';
import snapshot from './tender-search-snapshot.json';
import {fetchAdvertisedTenders,type SearchIndex} from './tender-search';
import {isOpenTender,type TenderNotice} from './tenders';

const etenders = {id:'etenders',label:'eTenders',url:'https://www.etenders.gov.za/Home/opportunities',keywords:/.*/,load:()=>fetchAdvertisedTenders()};
const seed = snapshot as Record<string,SearchIndex>;
const memory = new Map<string,SearchIndex>();
type Source = {id:string;label:string;url:string;load:()=>Promise<SearchIndex>};
export type SourceStatus = {id:string;label:string;url:string;state:'current'|'saved'|'unavailable';checkedAt:string;partial:boolean};
async function readSource(source:Source,savedOnly:boolean) {
  const key='public/tenders/index-v2/'+source.id+'.json';
  let cached=memory.get(source.id);
  let etag:string|undefined;
  if(!cached||Date.now()-Date.parse(cached.checkedAt)>120000){
    try{
      const obj=await env.BUCKET?.get(key);
      if(obj){etag=obj.etag;const saved=await obj.json<SearchIndex>();if(!cached||saved.checkedAt>cached.checkedAt)cached=saved;}
    }catch{/* The public source can still be checked. */}
  }
  let index=cached||seed[source.id];
  let state:SourceStatus['state']=index?'saved':'unavailable';
  if(cached&&Date.now()-Date.parse(cached.checkedAt)<120000){state='current';}
  else if(!savedOnly){
    try{
      const fresh=await source.load();
      if(!fresh.partial){
        index=fresh;
        memory.set(source.id,index);
        if(env.BUCKET)try{await env.BUCKET.put(key,JSON.stringify(index),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});}catch{/* Serve live results. */}
      }else if(!index){index=fresh;}
      state=index===fresh?'current':'saved';
    }catch{/* Retain independently dated source data on failure. */}
  }
  const status:SourceStatus={id:source.id,label:source.label,url:source.url,state,checkedAt:index?.checkedAt||'',partial:index?.partial??true};
  return {index,status};
}
export function distinctNotices(notices:TenderNotice[]){
  const seen=new Set<string>();
  return notices.filter(n=>{
    const key=(n.buyer+'|'+n.reference).toLowerCase().replace(/[^\p{L}\p{N}|]/gu,'');
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}
export async function discoverTenders(keywords:string,savedOnly=false) {
  const specific=buyerSources.filter(s=>s.keywords.test(keywords));
  const sources=[etenders,...(specific.length?specific:buyerSources)];
  const entries=await Promise.all(sources.map(s=>readSource(s,savedOnly)));
  const statuses=entries.map(e=>e.status);
  const index:SearchIndex={notices:distinctNotices(entries.flatMap(e=>e.index?.notices||[])).filter(n=>isOpenTender(n)&&!(n.publishedAt&&Date.parse(n.publishedAt)>Date.now())),checkedAt:statuses.map(s=>s.checkedAt).sort().at(-1)||'',partial:statuses.some(s=>s.state!=='current'||s.partial)};
  return {index,sources:statuses};
}
