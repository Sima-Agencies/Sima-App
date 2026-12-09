import {getChatGPTUser} from '../../chatgpt-auth';
import {prospectCities,prospectTypes} from '../../../lib/prospect-categories';
import {prospectSchema} from '../../../lib/lead-notifier';
import {readTenderFeed,refreshTenderFeed} from '../../../lib/tender-feed-service';
export const dynamic='force-dynamic';
const cache=new Map<string,{at:number,items:unknown[]}>();
const requests=new Map<string,number[]>();
const clean=(value:unknown)=>typeof value==='string'?value.trim().slice(0,250):'';
function http(value:unknown){try{const url=new URL(clean(value));return ['http:','https:'].includes(url.protocol)?url.href:''}catch{return ''}}
function mapProspect(element:Record<string,unknown>){
 const tags=(element.tags&&typeof element.tags==='object'?element.tags:{}) as Record<string,unknown>;
 const name=clean(tags.name),kind=clean(element.type),id=element.id;
 if(!name||!['node','way','relation'].includes(kind)||typeof id!=='number'||!Number.isSafeInteger(id))return null;
 const email=clean(tags['contact:email']||tags.email);
 return prospectSchema.parse({id:`${kind}-${id}`,name,phone:clean(tags['contact:phone']||tags.phone),email:/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email)?email:'',website:http(tags.website||tags['contact:website']),address:[tags['addr:housenumber'],tags['addr:street'],tags['addr:suburb']].map(clean).filter(Boolean).join(' ').slice(0,250),mapUrl:`https://www.openstreetmap.org/${kind}/${id}`,socials:[['Facebook',tags['contact:facebook']||tags.facebook],['LinkedIn',tags['contact:linkedin']||tags.linkedin],['Instagram',tags['contact:instagram']||tags.instagram]].map(([label,value])=>({label,url:http(value)})).filter(item=>item.url)});
}
export async function GET(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in to search public business listings.'},{status:401});
 const p=new URL(request.url).searchParams,city=p.get('city')||'',type=p.get('type')||'',mode=p.get('mode')==='directory'?'directory':'intent',keyword=(p.get('keyword')||'').trim().slice(0,100);
 if(!Object.hasOwn(prospectCities,city)||!Object.hasOwn(prospectTypes,type))return Response.json({error:'Choose an available location and business type.'},{status:400});
 if(mode==='intent'&&keyword.length<3)return Response.json({error:'Add a service or product phrase to find published requests.'},{status:400});
 const key=mode+':'+city+':'+type+':'+keyword.toLowerCase(),now=Date.now(),cached=cache.get(key);
 if(cached&&now-cached.at<600000)return Response.json({prospects:cached.items,source:mode==='intent'?'Published procurement requests':'OpenStreetMap contributors',searchedAt:new Date(cached.at).toISOString()});
 const userKey=JSON.stringify(user).slice(0,200),recent=(requests.get(userKey)||[]).filter(at=>now-at<3600000);
 if(recent.length>=8)return Response.json({error:'Search limit reached. Try again in an hour.'},{status:429});
 requests.set(userKey,[...recent,now]);if(requests.size>500)requests.clear();
 if(mode==='intent'){
  try{
   const province=({Johannesburg:'Gauteng',Pretoria:'Gauteng','Cape Town':'Western Cape',Durban:'KwaZulu-Natal',Polokwane:'Limpopo',Mbombela:'Mpumalanga',Bloemfontein:'Free State',Gqeberha:'Eastern Cape'} as Record<string,string>)[city];
   const terms=keyword.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(term=>term.length>=3);
   const feed=await refreshTenderFeed(keyword).catch(()=>readTenderFeed(keyword));
   const prospects=feed.notices.filter(notice=>{
    const content=(notice.title+' '+notice.description).toLowerCase();
    return notice.status==='open'&&Date.parse(notice.closesAt)>now&&Boolean(notice.sourceUrl)&&(!notice.province||notice.province.toLowerCase()===province.toLowerCase())&&terms.length>0&&terms.every(term=>content.includes(term));
   }).map(notice=>{
    const email=notice.description.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||'';
    const remaining=Math.ceil((Date.parse(notice.closesAt)-now)/86400000);
    const title=notice.title.slice(0,500);
    return prospectSchema.parse({id:('request-'+notice.id).slice(0,80),name:notice.buyer||'Published buyer',email,phone:'',address:notice.province||'',mapUrl:notice.sourceUrl,source:'public-request',evidence:title,closesAt:notice.closesAt,fitScore:Math.min(95,65+Math.min(terms.length,3)*6+(email?8:0)+(remaining>=7&&remaining<=30?4:0))});
   }).sort((a,b)=>b.fitScore-a.fitScore||Date.parse(a.closesAt)-Date.parse(b.closesAt)).slice(0,60);
   if(cache.size>100)cache.clear();cache.set(key,{at:now,items:prospects});
   return Response.json({prospects,source:'Published procurement requests',searchedAt:new Date(now).toISOString()});
  }catch{return Response.json({error:'Published buyer requests are unavailable right now. Please try again later.'},{status:503});}
 }
 const [lat,lon]=prospectCities[city as keyof typeof prospectCities],{tag,value}=prospectTypes[type as keyof typeof prospectTypes];
 const category=value==='.+'?`["${tag}"]`:`["${tag}"~"^(${value})$"]`;
 const query=`[out:json][timeout:20];nwr(around:10000,${lat},${lon})["name"]${category};out center 140;`;
 for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter']){
  try{
   const response=await fetch(endpoint,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(25000),headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8',Accept:'application/json'},body:new URLSearchParams({data:query})});
   if(!response.ok)throw Error('Provider unavailable');
   const body=await response.json() as {elements?:Record<string,unknown>[]};
   const seen=new Set<string>();const items=(body.elements||[]).map(mapProspect).filter(item=>{if(!item||seen.has(item.name.toLowerCase()))return false;seen.add(item.name.toLowerCase());return true}).sort((a,b)=>Number(Boolean(b!.phone||b!.email))-Number(Boolean(a!.phone||a!.email))).slice(0,60);
   if(cache.size>100)cache.clear();cache.set(key,{at:now,items});
   return Response.json({prospects:items,source:'OpenStreetMap contributors',searchedAt:new Date(now).toISOString()});
  }catch{/* Try the next public listing provider. */}
 }
 return Response.json({error:'Public listings are unavailable right now. Please try again later.'},{status:503});
}
