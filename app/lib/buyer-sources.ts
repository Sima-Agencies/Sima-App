import type {TenderNotice} from './tenders.ts';
import type {SearchIndex} from './tender-search.ts';

const sources = [
  {id:'jda',label:'Johannesburg Development Agency',url:'https://www.jda.org.za/procurement/current-tenders/',keywords:/design|strateg|marketing|screen|digital|media|construction|engineering|infrastructure|johannesburg|gauteng/i},
  {id:'sita-bids',label:'SITA bids',url:'https://rfq.sita.co.za/TendersAdministration/invitations.asp',keywords:/digital|market|brand|web|software|network|technology|cyber|ICT|cloud|hardware|data|design/i},
  {id:'sita-rfqs',label:'SITA RFQs',url:'https://rfq.sita.co.za/RFQ/RFQInvitations.asp',keywords:/digital|market|brand|web|software|network|technology|cyber|ICT|cloud|hardware|data|design/i},
  {id:'nhls',label:'National Health Laboratory Service',url:'https://www.nhls.ac.za/supply-chain/latest-rfqs-2/',keywords:/health|medic|laborator|suppl|equipment|cleaning|transport|software|technology|ICT/i},
  {id:'mict',label:'MICT SETA',url:'https://mict.org.za/supplychain/open-request-for-quotations/',keywords:/media|digital|skills|training|technology|ICT|education|workshop|branding|design/i},
] as const;
type Source = typeof sources[number];

function plain(cell:string) {
  const named:Record<string,string>={nbsp:' ',amp:'&',quot:'"',apos:"'",ndash:'–',rsquo:'’'};
  return cell.replace(/<[^>]*>/g,' ').replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi,(entity:string,code:string)=>{
    if(code[0]!=='#')return Object.hasOwn(named,code.toLowerCase())?named[code.toLowerCase()]:entity;
    const n=code[1]==='x'?parseInt(code.slice(2),16):Number(code.slice(1));
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';
  }).replace(/\s+/g,' ').trim();
}
function dateZA(value:string,defaultTime:string) {
  const d=value.match(/\b(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2})[:h](\d{2})\s*(am|pm)?)?/i);
  if(!d)return '';
  let hour=Number(d[4]),minute=Number(d[5]);
  if(!d[4]) [hour,minute]=defaultTime.split(':').map(Number);
  else if(d[6]) hour=hour%12+(d[6].toLowerCase()==='pm'?12:0);
  const ms=Date.parse(d[3]+'-'+d[2]+'-'+d[1]+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00+02:00');
  return Number.isFinite(ms)?new Date(ms).toISOString():'';
}
function officialLink(cell:string,source:Source){
  for(const match of cell.matchAll(/href\s*=\s*["']([^"']+)["']/gi)){
    try{
      const url=new URL(match[1].replace(/&amp;/g,'&'),source.url);
      const domain=new URL(source.url).hostname.replace(/^www\./,'');
      if(url.protocol==='https:'&&!url.username&&!url.password&&(url.hostname===domain||url.hostname.endsWith('.'+domain)))return url.href;
    }catch{/* Continue to the next published link. */}
  }
  return '';
}
export function parseBuyerNotices(source:Source,html:string,now=Date.now()):TenderNotice[]{
  const rows=html.replace(/<!--[\s\S]*?-->/g,'').match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[];
  const markup=rows.filter(r=>/<th\b/i.test(r)).map(plain).join(' ');
  const sita=source.id.startsWith('sita-'),jda=source.id==='jda',mict=source.id==='mict';
  if(!/Closing Date/i.test(markup)||!(sita?/Download Documents/i:jda?/Bid Number/i:mict?/Description/i:/RFQ/i).test(markup))throw Error(source.label+' listing format unavailable');
  const notices:TenderNotice[]=[];
  let datedRows=0;
  for(const row of rows){
    const cells=Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>m[1]);
    if(cells.length<(sita||jda?4:mict?6:8))continue;
    const values=cells.map(plain);
    if(!sita&&!jda&&!/^open RFQ$/i.test(values[1])){
      if(/closed|cancel|award/i.test(values[1]))datedRows++;
      continue;
    }
    const reference=values[sita||jda?1:0];
    if(sita&&!/^(RFQ|RFB|RFP)\b/i.test(reference))continue;
    const closesAt=dateZA(values[sita?cells.length-2:jda?3:mict?4:7],sita?'11:00':'00:00');
    const opened=jda?Date.parse(values[0]+' 00:00 GMT+0200'):Date.parse(dateZA(values[sita?0:3],'00:00'));
    if(!reference||!closesAt||!Number.isFinite(opened))continue;
    datedRows++;
    const description=sita?values[0].replace(/^Published Date:\s*\d{2}\/\d{2}\/\d{4}\s*/i,''):values[2];
    if(opened>now||Date.parse(closesAt)<=now||!description||/\b(?:cancelled|withdrawn|awarded)\b/i.test(description))continue;
    const record=sita?source.url+'#:~:text='+encodeURIComponent(reference):officialLink(cells[jda?2:mict?5:6],source);
    if(!record)continue;
    notices.push({id:(source.id+'-'+reference.replace(/[^\da-z]+/gi,'-')).slice(0,120),reference:reference.slice(0,200),buyer:sita?'State Information Technology Agency':source.label,
      title:description.slice(0,500),description:description.slice(0,6000),sourceUrl:record,documents:jda||sita?[]:[{title:reference.slice(0,250),url:record}],
      status:'open',province:jda?'Gauteng':'',updatedAt:'',publishedAt:new Date(opened).toISOString(),closesAt,eligibility:'',submission:''});
  }
  if(!datedRows&&rows.some(r=>/<td\b/i.test(r))&&!/no (?:records|results|data|entries|open (?:bids|tenders|rfqs))|no matching records/i.test(plain(html)))throw Error(source.label+' did not return a recognisable listing');
  return notices;
}
export const buyerSources=sources.map(source=>({...source,async load():Promise<SearchIndex>{
  const response=await fetch(source.url,{signal:AbortSignal.timeout(18000),headers:{Accept:'text/html'}});
  if(!response.ok)throw Error(source.label+' returned HTTP '+response.status);
  const html=await response.text();
  if(html.length>8000000)throw Error(source.label+' listing too large');
  const now=Date.now();
  return {notices:parseBuyerNotices(source,html,now),partial:false,checkedAt:new Date(now).toISOString()};
}}));
