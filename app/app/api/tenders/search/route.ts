import {env} from 'cloudflare:workers';
import {fetchAdvertisedTenders, searchIndex, type SearchIndex} from '../../../../lib/tender-search';
import {provinces} from '../../../../lib/tenders';
export const dynamic = 'force-dynamic';

const indexKey = 'public/tenders/advertised-index-v1.json';
const maxAge = 120000;
let recent:SearchIndex|undefined;
function fresh(index:SearchIndex|undefined) {return !!index && Date.now()-Date.parse(index.checkedAt)<maxAge;}

async function advertisedIndex(savedOnly:boolean) {
  if (recent && fresh(recent)) return {index:recent,available:true};
  let saved=recent;
  let etag:string|undefined;
  try {
    const object=await env.BUCKET?.get(indexKey);
    if(object){
      const stored=await object.json<SearchIndex>();
      etag=object.etag;
      if(!saved||stored.checkedAt>saved.checkedAt)saved=stored;
    }
  } catch { /* An unavailable cache must not prevent a live search. */ }
  if(fresh(saved)||savedOnly){if(saved)recent=saved;return {index:saved,available:true};}
  try {
    const index=await fetchAdvertisedTenders();
    recent=index;
    if(!index.partial&&env.BUCKET) {
      try {
        // A slower concurrent request cannot replace another worker's newer snapshot.
        await env.BUCKET.put(indexKey,JSON.stringify(index),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
      } catch { /* The live result remains usable when storage is unavailable. */ }
    }
    return {index,available:true};
  } catch(error) {
    console.warn('Public Treasury search failed',error instanceof Error?error.message:'upstream error');
    return {index:saved,available:false};
  }
}
export async function GET(request:Request) {
  const params = new URL(request.url).searchParams;
  const keywords = params.get('q') || '';
  const province = params.get('province') || 'All provinces';
  const offset = Number(params.get('offset') || 0);
  const savedOnly=params.get('saved')==='1';
  const headers = {'Cache-Control':'no-store'};
  if (keywords.length>600 || !provinces.includes(province) || !Number.isSafeInteger(offset) || offset<0 || offset>9000) {
    return Response.json({error:'Check the search criteria.'},{status:400,headers});
  }
  const {index,available}=await advertisedIndex(savedOnly);
  if(!index) return Response.json({error:'National Treasury live search is unavailable. The saved feed is unchanged.'},{status:savedOnly?404:503,headers});
  return Response.json({...searchIndex(index,keywords,province,offset),liveUnavailable:!available},{headers});
}
