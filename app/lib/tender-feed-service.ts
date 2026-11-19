import {env} from 'cloudflare:workers';
import {scanTenderFeed,type TenderFeed} from './tender-feed';
import {discoverTenders,distinctNotices} from './tender-discovery';
import initialFeed from './tender-initial.json';
const key='public/tenders/official-feed-v1.json';
async function readOcds(){
 const object=await env.BUCKET?.get(key);
 return object?object.json<TenderFeed>():initialFeed as TenderFeed;
}
async function combine(feed:TenderFeed,keywords:string,savedOnly:boolean){
 const {index,sources}=await discoverTenders(keywords,savedOnly);
 const inactive=feed.notices.filter(n=>n.status==='cancelled'||n.status==='awarded');
 const notices=distinctNotices([...inactive,...index.notices,...feed.notices]);
 return {...feed,notices,sourceChecks:sources};
}
export async function readTenderFeed(keywords=''){return combine(await readOcds(),keywords,true);}
export async function refreshTenderFeed(keywords=''){
 if(!env.BUCKET)throw Error('Tender feed storage is unavailable.');
 const object=await env.BUCKET.get(key);
 const previous=object?await object.json<TenderFeed>():initialFeed as TenderFeed;
 const current=!previous.partial&&Date.now()-Date.parse(previous.checkedAt)<30*60*1000;
 const independent=discoverTenders(keywords);
 let next=previous;
 let error='';
 try{
   if(!current){
     next=await scanTenderFeed(previous);
     const stored=await env.BUCKET.put(key,JSON.stringify(next),{onlyIf:object?{etagMatches:object.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
     if(!stored)next=await readOcds();
   }
 }catch{error='The eTenders OCDS feed is unavailable. Its last saved scan has been retained.';next=previous;}
 await independent;
 const result=await combine(next,keywords,true);
 return {...result,error:error||next.error};
}
