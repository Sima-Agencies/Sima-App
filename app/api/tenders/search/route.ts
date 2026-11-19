import {discoverTenders} from '../../../../lib/tender-discovery';
import {searchIndex} from '../../../../lib/tender-search';
import {provinces} from '../../../../lib/tenders';
export const dynamic='force-dynamic';
export async function GET(request:Request){
  const p=new URL(request.url).searchParams,q=p.get('q')||'',province=p.get('province')||'All provinces',offset=Number(p.get('offset')||0);
  const headers={'Cache-Control':'no-store'};
  if(q.length>600||!provinces.includes(province)||!Number.isSafeInteger(offset)||offset<0||offset>9000)return Response.json({error:'Check the search criteria.'},{status:400,headers});
  const {index,sources}=await discoverTenders(q,p.get('saved')==='1');
  const matches=searchIndex(index,q,province,offset);
  const alternatives=matches.total===0?searchIndex(index,'',province).notices.slice(0,4):[];
  return Response.json({...matches,sources,alternatives,liveUnavailable:sources.every(s=>s.state!=='current')},{headers});
}
