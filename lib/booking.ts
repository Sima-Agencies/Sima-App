import {z} from 'zod';
import type {Workspace} from './workspace';

const clockTime=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const bookingSettingsSchema=z.object({
 enabled:z.boolean().default(true),
 weekdays:z.array(z.number().int().min(0).max(6)).max(7).default([1,2,3,4,5]),
 openTime:clockTime.default('09:00'),
 closeTime:clockTime.default('17:00'),
 slotMinutes:z.union([z.literal(30),z.literal(60),z.literal(90)]).default(60),
 noticeHours:z.number().int().min(0).max(72).default(2),
 maxDays:z.number().int().min(7).max(120).default(60),
 services:z.array(z.string().trim().min(1).max(100)).min(1).max(50).default(['Consultation']),
}).refine(value=>minutes(value.closeTime)>minutes(value.openTime),{message:'Closing time must be after opening time.'});
export type BookingSettings=z.infer<typeof bookingSettingsSchema>;
export type BusySlot={startAt:string;endAt:string};
export function manualBookingServices(workspace:Workspace|undefined,manual:string[]=[]){
 // Older schedules could inherit invoice lines. Keep those private until the
 // owner explicitly marks a catalogue offering bookable.
 const normalize=(name:string)=>name.normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase();
 const historical=new Set([...(workspace?.invoices||[]),...(workspace?.quotes||[])]
  .flatMap(document=>document.lines.map(line=>normalize(line.description))));
 const products=new Map((workspace?.products||[]).map(item=>[normalize(item.name),item]));
 return manual.filter(name=>{
  const key=normalize(name),item=products.get(key);
  if(item)return !!item.active&&!!item.bookable&&!item.customerIds?.length;
  return !historical.has(key);
 });
}
export function bookableServices(workspace:Workspace|undefined,manual:string[]=[]){
 // Invoice and quote line items often contain client names, prices or private project details.
 // An invoice item or ordinary catalogue item is private until the owner marks it bookable.
 const names=[...manualBookingServices(workspace,manual),...(workspace?.products||[]).filter(item=>item.active&&item.bookable&&!item.customerIds?.length).map(item=>item.name)];
 const seen=new Set<string>();return names.map(name=>name.replace(/\s+/g,' ').trim()).filter(name=>{if(!name||name.length>100||seen.has(name.toLocaleLowerCase()))return false;seen.add(name.toLocaleLowerCase());return true}).slice(0,50);
}
export function bookableServiceDuration(workspace:Workspace|undefined,service:string,defaultMinutes:number){
 const item=workspace?.products.find(product=>product.active&&product.bookable&&!product.customerIds?.length&&product.name===service);
 return item?.durationMinutes||defaultMinutes;
}
export type PublicBookingService = {name:string;description:string;duration:number;price?:number;priceType?:string;deposit?:number};

export function publicBookingServices(workspace:Workspace|undefined, manual:string[], defaultMinutes:number):PublicBookingService[] {
 const approved = new Map((workspace?.products || [])
  .filter(item => item.active && item.bookable && !item.customerIds?.length)
  .map(item => [item.name.trim().replace(/\s+/g,' ').toLowerCase(),item]));
 return bookableServices(workspace,manual).filter(name=>name.toLowerCase()!=='other').map(name=>{
  const item = approved.get(name.toLowerCase());
  return {
   name, description:item?.description || '', duration:item?.durationMinutes || defaultMinutes,
   price:item && item.pricingModel!=='request-quote' ? item.price : undefined,
   priceType:item?.pricingModel, deposit:item?.bookingDeposit || undefined,
  };
 });
}
export const bookingRequestSchema=z.object({
 startAt:z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/),
 name:z.string().trim().min(2).max(120),
 email:z.union([z.literal(''),z.string().trim().email().max(160)]).default(''),
 phone:z.string().trim().max(60).default(''),
 service:z.string().trim().min(1).max(100),
 otherService:z.string().trim().max(100).default(''),
 notes:z.string().trim().max(1000).default(''),
 consent:z.literal(true),
 website:z.string().max(200).default(''),
}).refine(value=>Boolean(value.email||value.phone),{message:'Add an email address or phone number.'}).refine(value=>value.service!=='Other'||Boolean(value.otherService),{message:'Describe the service you need.'});

export function minutes(value:string){const [hours,mins]=value.split(':').map(Number);return hours*60+mins}
function localDate(value:string){const date=new Date(value+'T12:00:00+02:00');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date:null}
function sastNow(now:Date){return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function endOfSlot(startAt:string,duration:number){const end=new Date(Date.parse(startAt+':00+02:00')+duration*60000);return new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(end).replace(' ','T')}
export function bookingSlots(settings:BookingSettings,date:string,busy:BusySlot[]=[],now=new Date(),durationMinutes:number=settings.slotMinutes){
 const day=localDate(date),today=localDate(sastNow(now));if(!settings.enabled||!day||!today)return [];
 const days=Math.round((day.getTime()-today.getTime())/86400000);
 if(days<0||days>settings.maxDays||!settings.weekdays.includes(day.getUTCDay()))return [];
 const slots:string[]=[];
 for(let start=minutes(settings.openTime);start+durationMinutes<=minutes(settings.closeTime);start+=settings.slotMinutes){
  const at=date+'T'+String(Math.floor(start/60)).padStart(2,'0')+':'+String(start%60).padStart(2,'0');
  const end=endOfSlot(at,durationMinutes);
  if(Date.parse(at+':00+02:00')<now.getTime()+settings.noticeHours*3600000)continue;
  if(busy.some(item=>item.startAt<end&&item.endAt>at))continue;
  slots.push(at);
 }
 return slots;
}
export function bookingStartAllowed(settings:BookingSettings,startAt:string,now=new Date(),durationMinutes:number=settings.slotMinutes){
 return bookingSlots(settings,startAt.slice(0,10),[],now,durationMinutes).includes(startAt);
}
