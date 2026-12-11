import {prospectSchema,type Prospect} from './lead-notifier.ts';

export type Citation={type?:string;url?:string;start_index?:number;end_index?:number;startIndex?:number;endIndex?:number};
export type Content={type?:string;text?:string;annotations?:Citation[]};
export type Interaction={steps?:{type?:string;content?:Content[]}[]};

function sourceUrl(raw:string){
 try{
  const url=new URL(raw),host=url.hostname.toLowerCase();
  if(!['https:','http:'].includes(url.protocol)||!host.includes('.')||host==='localhost'||host.endsWith('.local')||/^\d+\.\d+\.\d+\.\d+$/.test(host)||url.username||url.password)return '';
  return url.href.slice(0,500);
 }catch{return ''}
}
function sourceId(url:string){
 let first=2166136261,second=2166136261^0x9e3779b9;
 for(const char of url){const code=char.codePointAt(0)!;first=Math.imul(first^code,16777619);second=Math.imul(second^code,2246822519)}
 return 'request-'+(first>>>0).toString(16).padStart(8,'0')+(second>>>0).toString(16).padStart(8,'0');
}

// Only rows with a citation on that same row become leads. Search output without
// a linked source is deliberately discarded, even if the wording looks useful.
export function parseGroundedBuyerRequests(result:Interaction,keyword:string,now=new Date()):Prospect[]{
 const terms=keyword.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(part=>part.length>=3);
 const found=new Map<string,Prospect>();
 for(const step of result.steps||[]){
  if(step.type!=='model_output')continue;
  for(const block of step.content||[]){
   if(block.type!=='text'||!block.text)continue;
   let at=0;
   for(const raw of block.text.split('\n')){
    const start=at,end=start+raw.length;at=end+1;
    const fields=raw.replace(/^\s*(?:[-*]|\d+[.)])\s*/,'').split('|').map(value=>value.trim());
    if(fields.length!==4)continue;
    const [buyer,request,date,location]=fields;
    if(!buyer||!request||!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
    const age=(now.getTime()-Date.parse(date+'T00:00:00Z'))/86400000;
    if(!Number.isFinite(age)||age<0||age>45)continue;
    const lower=(buyer+' '+request).toLowerCase();
    if(terms.length&&!terms.some(term=>lower.includes(term)))continue;
    if(/\b(tender|rfp|procurement|bid number|government|vacancy|salary|hiring|employment|job opening)\b/i.test(lower))continue;
    const citation=(block.annotations||[]).find(item=>{
     const a=item.start_index??item.startIndex??-1,b=item.end_index??item.endIndex??-1;
     return item.type==='url_citation'&&a<end&&b>start&&sourceUrl(item.url||'');
    });
    const url=sourceUrl(citation?.url||'');if(!url||found.has(url))continue;
    const fit=Math.min(90,50+Math.min(terms.filter(term=>lower.includes(term)).length,3)*10+Math.max(0,20-Math.floor(age/3)));
    found.set(url,prospectSchema.parse({id:sourceId(url),name:buyer.slice(0,250),address:location.slice(0,250),mapUrl:url,source:'web-request',evidence:request.slice(0,500),postedAt:date,foundAt:now.toISOString(),fitScore:fit}));
   }
  }
 }
 return [...found.values()].sort((a,b)=>b.fitScore-a.fitScore).slice(0,20);
}
