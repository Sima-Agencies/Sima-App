import {env} from 'cloudflare:workers';
import {readBoundedJson} from '../../lib/request-security';
import {readTenderFeed,refreshTenderFeed} from '../../lib/tender-feed-service';
import {isOpenTender,matchTender} from '../../lib/tenders';
export const dynamic='force-dynamic';
const tools=[{name:'refresh_tender_notifier',description:'Refresh the shared public National Treasury tender feed. Continues a partial scan. Returns matches for the supplied comma-separated service keywords. Only the Site owner can run this writer. No private business documents are read or submitted.',inputSchema:{type:'object',properties:{keywords:{type:'string',maxLength:600},province:{type:'string',maxLength:100}},additionalProperties:false}},{name:'read_tender_notifier',description:'Read the persisted public tender feed status and matching open tender notices. Does not access private business records.',inputSchema:{type:'object',properties:{keywords:{type:'string',maxLength:600},province:{type:'string',maxLength:100}},additionalProperties:false}}];
export async function POST(request:Request){
 let id:unknown=null;
 try{
  const rpc=await readBoundedJson(request,5000) as {id?:unknown;method?:string;params?:{name?:string;arguments?:{keywords?:string;province?:string}}};id=rpc.id??null;
  const reply=(result:unknown)=>Response.json({jsonrpc:'2.0',id,result});
  if(rpc.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
  if(rpc.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'SIMA Tender Notifier',version:'1.0.0'}});
  if(rpc.method==='notifications/initialized')return new Response(null,{status:204});
  if(rpc.method==='tools/list')return reply({tools});
  if(rpc.method!=='tools/call'||!tools.some(t=>t.name===rpc.params?.name))return Response.json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
  const writer=rpc.params?.name==='refresh_tender_notifier';
  // Header identity is supplied by Sites dispatch. Service bypass tokens alone supply no identity.
  const email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if(writer&&(!env.TENDER_FEED_OWNER_EMAIL||email!==env.TENDER_FEED_OWNER_EMAIL.toLowerCase()))return reply({isError:true,content:[{type:'text',text:'Only the Site owner may refresh the tender feed.'}]});
  const args=rpc.params?.arguments||{};
  if(typeof (args.keywords??'')!=='string'||(args.keywords||'').length>600||typeof (args.province??'')!=='string'||(args.province||'').length>100)throw Error('Invalid matching preferences.');
  const previous=await readTenderFeed(args.keywords);const feed=writer?await refreshTenderFeed(args.keywords):previous;
  const oldIds=new Set(previous?.notices.map(n=>n.id)||[]);
  const matches=(feed?.notices||[]).filter(n=>isOpenTender(n)&&matchTender(n,args.keywords||'',args.province||'All provinces').matches).sort((a,b)=>a.closesAt.localeCompare(b.closesAt));
  return reply({content:[{type:'text',text:JSON.stringify({checkedAt:feed?.checkedAt,scanned:feed?.scanned,partial:feed?.partial,matchCount:matches.length,newMatchingCount:writer?matches.filter(n=>!oldIds.has(n.id)).length:undefined,matches:matches.slice(0,40),error:feed?.error,sourceChecks:feed?.sourceChecks,source:'eTenders and government buyer listings',readback:'/api/tenders'})}]});
 }catch(error){return Response.json({jsonrpc:'2.0',id,result:{isError:true,content:[{type:'text',text:error instanceof Error?error.message:'Tender operation failed.'}]}});}
}
