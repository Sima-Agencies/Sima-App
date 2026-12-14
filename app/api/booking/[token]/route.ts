import {sendWorkspacePush} from '../../../../lib/browser-push';
import {env,waitUntil} from 'cloudflare:workers';
import {bookingOwnerEmail, runBookingDelivery} from '../../../../lib/booking-delivery';
import {enqueueBookingEmail} from '../../../../lib/email-outbox';
import {ZodError} from 'zod';
import {bookingRequestSchema,bookingSettingsSchema,bookingStartAllowed,bookableServices,publicBookingServices,endOfSlot} from '../../../../lib/booking';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {expandStoredWorkspace} from '../../../../lib/workspace-storage';
import {workspaceSchema,type Workspace} from '../../../../lib/workspace';

export const dynamic='force-dynamic';
type ScheduleRow={workspace_id:string;enabled:number;weekdays:string;open_time:string;close_time:string;slot_minutes:number;notice_hours:number;max_days:number;services:string};
const tokenPattern=/^[a-f0-9-]{72}$/;
async function schedule(token:string){if(!tokenPattern.test(token))return null;return env.DB!.prepare('SELECT workspace_id,enabled,weekdays,open_time,close_time,slot_minutes,notice_hours,max_days,services FROM sima_booking_schedules WHERE token=?').bind(token).first<ScheduleRow>();}
function settings(row:ScheduleRow){return bookingSettingsSchema.parse({enabled:!!row.enabled,weekdays:JSON.parse(row.weekdays),openTime:row.open_time,closeTime:row.close_time,slotMinutes:row.slot_minutes,noticeHours:row.notice_hours,maxDays:row.max_days,services:JSON.parse(row.services)});}
async function workspaceFor(row:ScheduleRow):Promise<Workspace|undefined>{
 const stored=await env.DB!.prepare('SELECT data FROM sima_workspaces WHERE user_id=?').bind(row.workspace_id).first<{data:string}>();
 if(!stored)return undefined;
 try{return workspaceSchema.safeParse(expandStoredWorkspace(JSON.parse(stored.data))).data}catch{return undefined}
}
function publicSettings(row:ScheduleRow,workspace:Workspace|undefined){const config=settings(row);return {...config,services:bookableServices(workspace,config.services)}}

export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 try{const {token}=await params,row=await schedule(token);if(!row)return Response.json({error:'This booking link was not found.'},{status:404});
  if(!row.enabled)return Response.json({error:'Online bookings are paused for this business. Please ask the business to switch them on in Booking settings.'},{status:409});
  const workspace=await workspaceFor(row),brand=workspace?.brand,profile=workspace?.publicProfile;
  const business=brand?.business||profile?.name||'This business';
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Johannesburg'});
  const bookings=await env.DB!.prepare("SELECT start_at AS startAt,end_at AS endAt FROM sima_bookings WHERE workspace_id=? AND status='booked' AND start_at>=? ORDER BY start_at LIMIT 500").bind(row.workspace_id,today).all<{startAt:string;endAt:string}>();
  const colour=(value:string|undefined,fallback:string)=>/^#[a-f\d]{6}$/i.test(value||'')?value:fallback;
  const config=publicSettings(row,workspace);
  const serviceCatalogue=publicBookingServices(workspace,config.services,config.slotMinutes);
  const serviceDurations=Object.fromEntries(serviceCatalogue.map(service=>[service.name,service.duration]));
  return Response.json({business,logo:profile?.logo||brand?.logo||'',cover:profile?.cover||'',location:profile?.location||'',primary:colour(profile?.primary||brand?.primary,'#513b68'),accent:colour(profile?.accent||brand?.accent,'#d6fa28'),settings:config,serviceDurations,serviceCatalogue,busy:bookings.results},{headers:{'Cache-Control':'no-store'}});
 }catch(error){console.error('Public booking calendar failed',error);return Response.json({error:'Unable to load this booking calendar right now.'},{status:500});}
}

export async function POST(request:Request,{params}:{params:Promise<{token:string}>}){
 if(!isSameOrigin(request))return Response.json({error:'Open the booking page to reserve a time.'},{status:403});
 try{const {token}=await params,row=await schedule(token);if(!row||!row.enabled)return Response.json({error:'This booking page is unavailable.'},{status:404});
  const value=bookingRequestSchema.parse(await readBoundedJson(request,3500));if(value.website)return Response.json({ok:true});
  const workspace=await workspaceFor(row),config=publicSettings(row,workspace);
  const selected=publicBookingServices(workspace,config.services,config.slotMinutes).find(service=>service.name===value.service);
  const duration=selected?.duration||config.slotMinutes;
  if(value.service!=='Other'&&!selected||!bookingStartAllowed(config,value.startAt,new Date(),duration))return Response.json({error:'Choose an available service and time.'},{status:400});
  const endAt=endOfSlot(value.startAt,duration),db=env.DB!,createdAt=new Date().toISOString(),service=value.service==='Other'?value.otherService:value.service;
  const count=await db.prepare('SELECT COUNT(*) AS n FROM sima_bookings WHERE workspace_id=? AND created_at>=? AND '+(value.email?'email=?':'phone=?')).bind(row.workspace_id,new Date(Date.now()-86400000).toISOString(),value.email||value.phone).first<{n:number}>();
  if((count?.n||0)>=5)return Response.json({error:'Please contact the business to arrange another booking.'},{status:429});
  const id=crypto.randomUUID();
  const ownerEmail=await bookingOwnerEmail(db,row.workspace_id);
  const [result]=await db.batch([
   db.prepare("INSERT INTO sima_bookings(id,workspace_id,start_at,end_at,name,email,phone,service,notes,status,created_at) SELECT ?,?,?,?,?,?,?,?,?, 'booked',? WHERE EXISTS(SELECT 1 FROM sima_booking_schedules WHERE workspace_id=? AND token=? AND enabled=1) AND NOT EXISTS(SELECT 1 FROM sima_bookings WHERE workspace_id=? AND status='booked' AND start_at<? AND end_at>?)").bind(id,row.workspace_id,value.startAt,endAt,value.name,value.email,value.phone,service,value.notes,createdAt,row.workspace_id,token,row.workspace_id,endAt,value.startAt),
   enqueueBookingEmail(db,row.workspace_id,id,'booking_owner',ownerEmail,Date.now()),
   enqueueBookingEmail(db,row.workspace_id,id,'booking_client',value.email,Date.now()),
  ]);
  if(!result.meta.changes)return Response.json({error:'That time was just booked. Choose another slot.'},{status:409});
  waitUntil(Promise.allSettled([runBookingDelivery(id),sendWorkspacePush(row.workspace_id)]).then(results=>{
   if(results.some(result=>result.status==='rejected'))console.warn('Booking notification processing failed.');
  }));
  return Response.json({ok:true,id,startAt:value.startAt,endAt},{headers:{'Cache-Control':'no-store'}});
 }catch(error){
  // Never show internal validation output to the public; log it for the owner instead.
  if(!(error instanceof ZodError))console.error('Public booking failed',error);
  return Response.json({error:'Check your details and try again: choose a time, add your name and a phone number or email, and accept the privacy notice.'},{status:400});
 }
}
