import { z } from 'zod';
import { env } from 'cloudflare:workers';
import { reserveAIRequest } from '../../../../lib/ai-quota';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { resolveWorkspace } from '../../../../lib/workspace-access';
import { isSameOrigin, readBoundedBytes, readBoundedJson } from '../../../../lib/request-security';
import { publicDnsAddress, publicWebsiteUrl, websiteSuggestions,websiteLogoSource } from '../../../../lib/website-profile';

const noStore = { 'Cache-Control':'no-store' };
const maxBytes = 1_250_000;
const dnsResponse=z.object({Status:z.number(),Answer:z.array(z.object({type:z.number(),data:z.string()})).optional()});

async function checkPublicDns(host: string, signal: AbortSignal) {
 const addresses = (await Promise.all(['A','AAAA'].map(async type=>{
  const query = new URLSearchParams({name:host,type});
  const response=await fetch('https://cloudflare-dns.com/dns-query?'+query,{headers:{Accept:'application/dns-json'},signal,redirect:'error'});
  if(!response.ok)throw Error('The website address could not be checked.');
  const result=dnsResponse.parse(await response.json());
  if(result.Status!==0)throw Error('The website address could not be resolved.');
  return (result.Answer||[]).filter(record=>record.type===1||record.type===28).map(record=>record.data);
 }))).flat();
 if(!addresses.length||addresses.some(address=>!publicDnsAddress(address)))throw Error('Enter a website with a public internet address.');
}

async function fetchWebsite(start: URL, signal: AbortSignal) {
 let url=start;
 for(let hop=0;hop<4;hop++){
  await checkPublicDns(url.hostname,signal);
  const response=await fetch(url,{headers:{Accept:'text/html, application/xhtml+xml'},redirect:'manual',signal});
  if(response.status>=300&&response.status<400){
   const location=response.headers.get('location');
   await response.body?.cancel();
   if(!location)throw Error('The website redirect could not be followed.');
   url=publicWebsiteUrl(new URL(location,url).href);continue;
  }
  if(!response.ok||!/(text\/html|application\/xhtml\+xml)/i.test(response.headers.get('content-type')||'')){
   await response.body?.cancel();
   throw Error('The website did not return a readable public page.');
  }
  return {url,response};
 }
 throw Error('The website redirects too many times.');
}

async function siteImage(source:string,url:URL,maxBytes=200000){
 try{
  const imageUrl=new URL(source,url);
  if(imageUrl.protocol!=='https:'||imageUrl.hostname!==url.hostname||imageUrl.username||imageUrl.password||imageUrl.port)return '';
  const response=await fetch(imageUrl,{redirect:'error',signal:AbortSignal.timeout(5000)});
  const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(!response.ok||!['image/png','image/jpeg','image/webp'].includes(mime)){await response.body?.cancel();return ''}
  const image=await readBoundedBytes(response,maxBytes);
  return `data:${mime};base64,${btoa(Array.from(image,byte=>String.fromCharCode(byte)).join(''))}`;
 }catch{return ''}
}

export async function POST(request: Request) {
 const user=await getChatGPTUser();
 if(!user||!isSameOrigin(request))return Response.json({error:'Sign in from your workspace to import website details.'},{status:403});
 try{
  const access=await resolveWorkspace(request,user);
  if(access.demo||!['owner','editor'].includes(access.role))return Response.json({error:'An editable business workspace is required.'},{status:403});
  const input=z.object({website:z.string().trim().min(1).max(1000)}).parse(await readBoundedJson(request,2000));
  const publicUrl=publicWebsiteUrl(input.website);
  if(!env.DB)return Response.json({error:'Website import is temporarily unavailable.'},{status:503,headers:noStore});
  if(!await reserveAIRequest(env.DB,'website-profile:'+user.userId))return Response.json({error:'Too many imports. Try again in a minute.'},{status:429,headers:{...noStore,'Retry-After':'60'}});
  const {url,response}=await fetchWebsite(publicUrl,AbortSignal.timeout(9000));
  const bytes=await readBoundedBytes(response,maxBytes);
  const meta:Record<string,string>={};
  const scripts:string[]=[];
  let title='',heading='',json='',headerLogo='';
  const parser=new HTMLRewriter()
   .on('meta',{element(element){
    const key=(element.getAttribute('property')||element.getAttribute('name')||'').toLowerCase();
    if(['og:site_name','description','og:description','twitter:description','og:logo','og:image','theme-color'].includes(key)&&!meta[key])meta[key]=(element.getAttribute('content')||'').slice(0,5000);
   }})
   .on('header img,nav img',{element(element){
    if(headerLogo)return;
    const hint=((element.getAttribute('alt')||'')+' '+(element.getAttribute('class')||'')).toLowerCase();
    if(/logo|brand/.test(hint))headerLogo=(element.getAttribute('src')||element.getAttribute('data-src')||'').slice(0,1000);
   }})
   .on('title',{text(chunk){if(title.length<500)title+=chunk.text.slice(0,500-title.length);}})
   .on('h1',{text(chunk){if(heading.length<160)heading+=chunk.text.slice(0,160-heading.length);}})
   .on('script[type="application/ld+json"]',{text(chunk){
    if(scripts.length<12&&json.length<50000)json+=chunk.text.slice(0,50000-json.length);
    if(chunk.lastInTextNode&&json){scripts.push(json);json='';}
   }});
  await parser.transform(new Response(bytes.buffer as ArrayBuffer,{headers:{'Content-Type':'text/html; charset=utf-8'}})).arrayBuffer();
  const suggestions=websiteSuggestions(meta,title,heading,scripts);
  const logoSource=websiteLogoSource(scripts)||meta['og:logo']||headerLogo;
  if(logoSource)suggestions.logo=await siteImage(logoSource,url);
  if(meta['og:image']&&meta['og:image']!==logoSource)suggestions.cover=await siteImage(meta['og:image'],url,240000);
  if(!Object.keys(suggestions).length)return Response.json({error:'This page did not advertise any profile details. Try the business home page or enter the details manually.'},{status:422,headers:noStore});
  return Response.json({source:url.href,suggestions},{headers:noStore});
 }catch(error){
  const message=error instanceof Error?error.message:'';
  const safe=/^(Enter a |The website |Check the |Invalid URL)/.test(message);
  return Response.json({error:safe?message:'Unable to read the public website. Check the HTTPS address or try a smaller page.'},{status:422,headers:noStore});
 }
}
