import {randomBytes} from 'node:crypto';
import nodemailer from 'nodemailer';
import {z} from 'zod';
import {env} from '@sima/runtime';
import {hash,safeReturn} from '../../../auth';
import {readBoundedJson} from '../../../../lib/request-security';
export const runtime='nodejs';export const dynamic='force-dynamic';

const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 const origin=process.env.APP_ORIGIN;if(!origin||request.headers.get('origin')!==origin)return reply({error:'Open sign-in from the Sima website.'},403);
 try{const body=z.object({email:z.string().trim().email().max(160),name:z.string().trim().min(2).max(100),returnTo:z.string().max(500).default('/')}).parse(await readBoundedJson(request,2000));const email=body.email.toLowerCase(),window=Math.floor(Date.now()/900000),key='email:'+hash(email);
 const ipKey='ip:'+hash(request.headers.get('x-sima-client-address')||'unknown');const ipAllowed=await env.DB.prepare('INSERT INTO sima_auth_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET window=excluded.window,count=CASE WHEN sima_auth_limits.window=excluded.window THEN sima_auth_limits.count+1 ELSE 1 END WHERE sima_auth_limits.window<>excluded.window OR sima_auth_limits.count<20 RETURNING count').bind(ipKey,window).first();if(!ipAllowed)return reply({error:'Too many sign-in requests. Please try later.'},429);const allowed=await env.DB.prepare('INSERT INTO sima_auth_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET window=excluded.window,count=CASE WHEN sima_auth_limits.window=excluded.window THEN sima_auth_limits.count+1 ELSE 1 END WHERE sima_auth_limits.window<>excluded.window OR sima_auth_limits.count<3 RETURNING count').bind(key,window).first();if(!allowed)return reply({error:'Please wait 15 minutes before requesting another sign-in link.'},429);
 const token=randomBytes(32).toString('hex'),expires=Date.now()+15*60000;
 await env.DB.prepare('DELETE FROM sima_auth_challenges WHERE expires_at<?').bind(Date.now()).run();
 await env.DB.prepare('INSERT INTO sima_auth_challenges(token_hash,email,name,expires_at) VALUES(?,?,?,?)').bind(hash(token),email,body.name,expires).run();
 const link=origin+'/api/auth/verify?token='+token+'&return_to='+encodeURIComponent(safeReturn(body.returnTo));
 const transport=process.env.SMTP_HOST?nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||465),secure:process.env.SMTP_SECURE!=='false',auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}}):nodemailer.createTransport({sendmail:true,newline:'unix',path:'/usr/sbin/sendmail'});
 try{await transport.sendMail({from:process.env.MAIL_FROM||'Sima Business Hub <admin@simaagencies.co.za>',to:email,subject:'Your secure Sima Business Hub sign-in link',text:'Open your Sima Business Hub securely:\n\n'+link+'\n\nThis link expires in 15 minutes and works once. If you did not request this, ignore this email. Sima will never ask for your email password.'});}catch{await env.DB.prepare('DELETE FROM sima_auth_challenges WHERE token_hash=?').bind(hash(token)).run();return reply({error:'Sign-in email could not be delivered. Please contact Sima.'},503);}
 return reply({message:'Check your inbox for your Sima sign-in link. It expires in 15 minutes.'});
 }catch{return reply({error:'Enter your name and a valid email address.'},400);}
}
