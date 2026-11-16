import {env} from 'cloudflare:workers';
import {scanTenderFeed,type TenderFeed} from './tender-feed';
import initialFeed from './tender-initial.json';
const key='public/tenders/official-feed-v1.json';
export async function readTenderFeed():Promise<TenderFeed|null>{
 const object=await env.BUCKET?.get(key);return object?object.json<TenderFeed>():initialFeed as TenderFeed;
}
export async function refreshTenderFeed(){
 if(!env.BUCKET)throw Error('Tender feed storage is unavailable.');
 const previous=await readTenderFeed();
 // Shared refresh cooldown limits duplicate scans from multiple businesses.
 if(previous&&!previous.partial&&Date.now()-Date.parse(previous.checkedAt)<30*60*1000)return previous;
 const next=await scanTenderFeed(previous);
 await env.BUCKET.put(key,JSON.stringify(next),{httpMetadata:{contentType:'application/json'}});
 return next;
}
