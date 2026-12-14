import {z} from 'zod';
import {addTimelineDays} from '../job-timeline.ts';

const evidenceSchema=z.object({
 text:z.string().max(500),line:z.number().int().min(1),
});
export const extractionSchema=z.object({
 intent:z.enum(['enquiry','quote','order','payment','supplier-invoice','tender','appointment','complaint','task','ignore']),
 customer:z.object({name:z.string().max(120),phone:z.string().max(20),email:z.string().max(160)}),
 amounts:z.array(z.object({value:z.number().min(0).max(1e12),evidence:evidenceSchema})),
 dates:z.array(z.object({value:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),evidence:evidenceSchema})),
 confidence:z.enum(['limited','review']),
 evidence:z.array(evidenceSchema).max(30),
});
export type Extraction=z.infer<typeof extractionSchema>;

export type ThreadMessage={speaker:string;date:string;time:string;text:string;line:number};
const prefixed=/^\[?(\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4})[, ]+\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?)\]?(?:\s*-)?\s+(.*)$/i;
const sender=/^([^:\n]{1,120}):\s*(.*)$/;
const system=/^(?:<Media omitted>|image omitted|video omitted|audio omitted|This message was deleted|Messages and calls are end-to-end encrypted)/i;
const weekly=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function dateValue(raw:string){
 const parts=raw.split(/[/.-]/).map(Number);
 const [d,m,y]=parts;
 const iso=String(y<100?2000+y:y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 return addTimelineDays(iso,0)===iso?iso:'';
}
function clockValue(raw:string){
 const [h,m]=raw.match(/\d+/g)?.map(Number)||[];
 const suffix=raw.replace(/[.\s]/g,'').slice(-2).toLowerCase();
 if(m>59||h>23||(['am','pm'].includes(suffix)&&(h<1||h>12)))return '';
 const hours=suffix==='am'?h%12:suffix==='pm'?(h%12)+12:h;
 return String(hours).padStart(2,'0')+':'+String(m).padStart(2,'0');
}

export function normalize(raw:string):ThreadMessage[]{
 const rows=raw.normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g,'').replaceAll('\r\n','\n').split('\n');
 const result:ThreadMessage[]=[];
 for(const [index,line] of rows.entries()){
  if(!line.trim()||system.test(line.trim()))continue;
  const heading=prefixed.exec(line.trim());
  if(heading){
   const opened=sender.exec(heading[3]);
   if(opened&&!system.test(opened[2])){
    result.push({speaker:opened[1].trim(),date:dateValue(heading[1]),time:clockValue(heading[2]),text:opened[2],line:index+1});
   }
   continue;
  }
  if(line.trim().startsWith('>'))continue;
  if(result.length)result[result.length-1].text+='\n'+line.trim();
  else result.push({speaker:'',date:'',time:'',text:line.trim(),line:index+1});
 }
 return result.slice(0,120);
}

export function normalPhone(value:string){
 const digits=value.replace(/[^\d+]/g,'');
 if(/^0[1-8]\d{8}$/.test(digits))return '+27'+digits.slice(1);
 if(/^\+?27[1-8]\d{8}$/.test(digits))return digits.startsWith('+')?digits:'+'+digits;
 return '';
}

export function classify(text:string):Extraction['intent']{
 const scores:[Extraction['intent'],RegExp][]=[
  ['complaint',/complaint|not happy|does not work|angijabule/i],
  ['payment',/proof of payment|payment made|ngikhokhile|paid invoice/i],
  ['supplier-invoice',/supplier invoice|invoice attached|faktuur/i],
  ['tender',/tender|request for bids|\brfq\b/i],
  ['quote',/quote|quotation|cost estimate|kwotasie|isilinganiso/i],
  ['appointment',/book an appointment|appointment|bhukha|afspraak/i],
  ['order',/place an order|purchase order|please order/i],
  ['task',/create a task|to-do|follow up|remind me|umsebenzi/i],
  ['ignore',/unsubscribe|newsletter|promotional email/i],
 ];
 return scores.find(([,pattern])=>pattern.test(text))?.[0]||'enquiry';
}

export function extract(raw:string,{today,owner}:{today:string;owner:string}):Extraction{
 const thread=normalize(raw);
 const ownerName=owner.trim().toLowerCase();
 const external=thread.filter(item=>!ownerName||item.speaker.toLowerCase()!==ownerName);
 const evidence=external.filter(item=>item.text).slice(0,30).map(item=>({text:item.text.slice(0,500),line:item.line}));
 const amounts:Extraction['amounts']=[],dates:Extraction['dates']=[];
 const text=external.map(item=>item.text).join('\n');
 for(const item of evidence){
  for(const match of item.text.matchAll(/(?:\b(?:ZAR|R)\s*(\d{1,3}(?:[ ,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*(k\b)?|\b(\d+(?:[.,]\d{1,2})?)\s*k\b)/gi)){
   let numeric=(match[1]||match[3]).replace(/ /g,'');
   if(numeric.includes('.')&&numeric.includes(','))numeric=numeric.replaceAll(',','');
   else numeric=numeric.replace(/,(?=\d{3}(?:\D|$))/g,'').replace(',','.');
   amounts.push({value:Number(numeric)*(match[2]||match[3]?1000:1),evidence:item});
  }
  for(const match of item.text.matchAll(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}|today|tomorrow|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|end of (?:this )?month)\b/gi)){
   const value=match[0].toLowerCase();
   let resolved='';
   if(/^\d{4}-/.test(value))resolved=addTimelineDays(value,0)===value?value:'';
   else if(value.includes('/'))resolved=dateValue(value);
   else if(value==='today'||value==='tomorrow')resolved=addTimelineDays(today,value==='today'?0:1);
   else if(value.startsWith('end of')){
    const [year,month]=today.split('-').map(Number);
    resolved=new Date(Date.UTC(year,month,0)).toISOString().slice(0,10);
   }else{
    const index=weekly.findIndex(weekday=>weekday.toLowerCase()===value);
    const current=new Date(today+'T00:00:00Z').getUTCDay();
    if(index!==-1)resolved=addTimelineDays(today,(index-current+7)%7||7);
   }
   if(resolved)dates.push({value:resolved,evidence:item});
  }
 }
 const candidates=text.match(/(?:\+?27|0)(?:[ .()-]*\d){9}\b/g)||[];
 const phone=candidates.map(normalPhone).find(Boolean)||external.map(item=>normalPhone(item.speaker)).find(Boolean)||'';
 const name=external.find(item=>item.speaker&&!normalPhone(item.speaker))?.speaker||'';
 return extractionSchema.parse({
  intent:classify(text),customer:{name,phone,email:text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0].slice(0,160)||''},
  amounts:amounts.filter(item=>item.value<=1e12).slice(0,30),
  dates:dates.slice(0,30),confidence:evidence.length?'review':'limited',evidence,
 });
}
