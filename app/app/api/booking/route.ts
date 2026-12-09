import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../chatgpt-auth';
import {bookingSettingsSchema,bookableServices} from '../../../lib/booking';
import {workspaceSchema} from '../../../lib/workspace';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {isSameOrigin,readBoundedJson} from '../../../lib/request-security';

export const dynamic='force-dynamic';
type ScheduleRow={token:string;enabled:number;weekdays:string;open_time:string;close_time:string;slot_minutes:number;notice_hours:number;max_days:number;services:string};
function settings(row:ScheduleRow){return bookingSettingsSchema.parse({enabled:!!row.enabled,weekdays:JSON.parse(row.weekdays),openTime:row.open_time,closeTime:row.close_time,slotMinutes:row.slot_minutes,noticeHours:row.notice_hours,maxDays:row.max_days,services:JSON.parse(row.services)});}
async function access(request:Request,editable=false){const user=await getChatGPTUser();if(!user)throw Error('Sign in required.');const workspace=await resolveWorkspace(request,user);if(workspace.demo||(editable&&!['owner','editor'].includes(workspace.role)))throw Error('Open an editable business workspace.');return workspace;}

export async function GET(request:Request){
 try{const {key,role}=await access(request),db=env.DB!;
  const select=()=>db.prepare('SELECT token,enabled,weekdays,open_time,close_time,slot_minutes,notice_hours,max_days,services FROM sima_booking_schedules WHERE workspace_id=?').bind(key).first<ScheduleRow>();
  let row=await select();
  // A new business has no saved schedule yet. Save the default hours so the page can show a real link straight away.
  if(!row&&['owner','editor'].includes(role)){
   const value=bookingSettingsSchema.parse({}),now=new Date().toISOString();
   await db.prepare('INSERT OR IGNORE INTO sima_booking_schedules(workspace_id,token,enabled,weekdays,open_time,close_time,slot_minutes,notice_hours,max_days,services,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(key,crypto.randomUUID()+crypto.randomUUID(),value.enabled?1:0,JSON.stringify(value.weekdays),value.openTime,value.closeTime,value.slotMinutes,value.noticeHours,value.maxDays,JSON.stringify(value.services),now,now).run();
   row=await select();
  }
  const bookings=await db.prepare("SELECT id,start_at AS startAt,end_at AS endAt,name,email,phone,service,notes,status,created_at AS createdAt FROM sima_bookings WHERE workspace_id=? AND start_at>=? ORDER BY start_at LIMIT 300").bind(key,new Date(Date.now()-30*86400000).toISOString().slice(0,10)).all();
  const saved=await db.prepare('SELECT data FROM sima_workspaces WHERE user_id=?').bind(key).first<{data:string}>();
  let workspace;try{if(saved)workspace=workspaceSchema.safeParse(JSON.parse(saved.data)).data}catch{/* Keep manual services if an older workspace needs repair. */}
  const config=row?settings(row):bookingSettingsSchema.parse({});
  return Response.json({settings:{...config,services:bookableServices(workspace,config.services)},url:row?new URL('/book/'+row.token,request.url).href:'',bookings:bookings.results},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to load bookings.'},{status:403});}
}

export async function PUT(request:Request){
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const {key}=await access(request,true),value=bookingSettingsSchema.parse(await readBoundedJson(request,3000)),db=env.DB!,now=new Date().toISOString(),token=crypto.randomUUID()+crypto.randomUUID();
  await db.prepare('INSERT INTO sima_booking_schedules(workspace_id,token,enabled,weekdays,open_time,close_time,slot_minutes,notice_hours,max_days,services,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(workspace_id) DO UPDATE SET enabled=excluded.enabled,weekdays=excluded.weekdays,open_time=excluded.open_time,close_time=excluded.close_time,slot_minutes=excluded.slot_minutes,notice_hours=excluded.notice_hours,max_days=excluded.max_days,services=excluded.services,updated_at=excluded.updated_at').bind(key,token,value.enabled?1:0,JSON.stringify([...new Set(value.weekdays)]),value.openTime,value.closeTime,value.slotMinutes,value.noticeHours,value.maxDays,JSON.stringify(value.services),now,now).run();
  const row=await db.prepare('SELECT token FROM sima_booking_schedules WHERE workspace_id=?').bind(key).first<{token:string}>();
  return Response.json({ok:true,url:row?new URL('/book/'+row.token,request.url).href:''},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to save booking hours.'},{status:400});}
}

export async function PATCH(request:Request){
 if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const {key}=await access(request,true),{id}=z.object({id:z.string().uuid()}).parse(await readBoundedJson(request,1000));
  const result=await env.DB!.prepare("UPDATE sima_bookings SET status='cancelled' WHERE id=? AND workspace_id=? AND status='booked'").bind(id,key).run();
  if(!result.meta.changes)return Response.json({error:'Booking not found or already cancelled.'},{status:404});
  return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to cancel booking.'},{status:400});}
}
