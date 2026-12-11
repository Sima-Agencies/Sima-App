import type {Prospect} from './lead-notifier';
import {publicDnsAddress} from './website-profile.ts';

const intent=/\b(looking for|seeking|need(?:s|ed)?|require(?:s|d)?|request(?:s|ed)?|want(?:s|ed)?|hiring a (?:supplier|provider|freelancer)|inviting (?:suppliers|providers|freelancers))\b/i;
const noise=new Set(['about','after','along','also','been','business','company','could','from','have','looking','need','needs','new','our','please','required','request','seeking','service','services','that','their','them','this','want','with','your']);
function terms(value:string){return [...new Set((value.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[]).filter(word=>!noise.has(word)))];}
function cleanText(raw:string){
 return raw.replace(/<(script|style|svg|nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,number:string)=>String.fromCodePoint(Number(number)))
  .replace(/&(?:nbsp|amp|quot|apos|lt|gt);/gi,value=>({nbsp:' ',amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'})[value.slice(1,-1).toLowerCase() as 'nbsp']||' ')
  .replace(/\s+/g,' ').trim();
}
function dateOnPage(text:string,date:string){
 const [year,month,day]=date.split('-').map(Number),name=new Date(Date.UTC(year,month-1,day)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'}),short=name.slice(0,3);
 const variants=[date,`${year}/${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}`,`${day}/${month}/${year}`,`${String(day).padStart(2,'0')}/${String(month).padStart(2,'0')}/${year}`,`${day} ${name} ${year}`,`${day} ${short} ${year}`,`${name} ${day}, ${year}`,`${short} ${day}, ${year}`];
 return variants.some(value=>text.toLowerCase().includes(value.toLowerCase()));
}
export function verifyBuyerRequestPage(raw:string,lead:Prospect){
 const text=cleanText(raw),words=terms(lead.evidence),required=Math.min(3,words.length);
 if(!required||!lead.postedAt)return null;
 let evidenceAt=-1;
 for(const match of text.matchAll(new RegExp(intent.source,'gi'))){
  const around=text.slice(Math.max(0,match.index-220),Math.min(text.length,match.index+700)).toLowerCase();
  if(words.filter(word=>around.includes(word)).length>=required){evidenceAt=match.index;break}
 }
 if(evidenceAt<0||!dateOnPage(text.slice(Math.max(0,evidenceAt-1000),Math.min(text.length,evidenceAt+1000)),lead.postedAt))return null;
 const near=text.slice(Math.max(0,evidenceAt-250),Math.min(text.length,evidenceAt+600));
 const email=near.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0]||'';
 const phone=near.match(/(?:\+27|0)[\d\s().-]{8,17}\d/)?.[0]?.trim()||'';
 return {...lead,email,phone,fitScore:Math.min(95,lead.fitScore+(email||phone?5:0))};
}
function publicUrl(raw:string){
 try{
  const url=new URL(raw),host=url.hostname.toLowerCase();
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.href.length>1000)return null;
  if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host)||/(?:^|\.)(?:localhost|local|internal|lan|test|invalid|example|onion|home|corp|arpa)$/.test(host))return null;
  return url;
 }catch{return null}
}
async function publicHost(host:string){
 try{
  const answers=(await Promise.all(['A','AAAA'].map(async type=>{
   const response=await fetch('https://cloudflare-dns.com/dns-query?'+new URLSearchParams({name:host,type}),{headers:{Accept:'application/dns-json'},redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!response.ok)return [];
   const result=await response.json() as {Answer?:{type?:number;data?:string}[]};
   return (result.Answer||[]).filter(row=>row.type===1||row.type===28).map(row=>row.data||'');
  }))).flat();
  return answers.length>0&&answers.every(publicDnsAddress);
 }catch{return false}
}
async function boundedText(response:Response){
 if(!response.body)return '';
 const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,result='';
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>300000)return '';result+=decoder.decode(value,{stream:true});}
  return result+decoder.decode();
 }finally{await reader.cancel().catch(()=>{});}
}
export async function verifyBuyerRequestSource(lead:Prospect,fetcher:typeof fetch=fetch,checkHost:(host:string)=>Promise<boolean>=publicHost){
 const url=publicUrl(lead.mapUrl);if(!url)return null;
 try{
  if(!await checkHost(url.hostname))return null;
  const response=await fetcher(url,{redirect:'manual',headers:{Accept:'text/html,text/plain'},signal:AbortSignal.timeout(8000)});
  if(!response.ok||!/(?:text\/html|text\/plain)/i.test(response.headers.get('content-type')||''))return null;
  if(Number(response.headers.get('content-length'))>300000)return null;
  const html=await boundedText(response);
  return html?verifyBuyerRequestPage(html,lead):null;
 }catch{return null}
}
