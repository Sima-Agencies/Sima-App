import {env} from 'cloudflare:workers';
export const sessionCookie='__Host-sima_login';
export const oauthCookie='__Host-sima_oauth';
const encoder=new TextEncoder();
export const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
export const hash=async(s:string)=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
export const randomToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export function cookieValue(raw:string,name:string){return raw.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
export function cookie(name:string,value:string,maxAge=28800){return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;}
export async function passwordRecord(password:string,salt=randomToken()){
 const pepper=env.SIMA_PASSWORD_PEPPER;if(!pepper)throw Error('Account registration is unavailable');
 const hmac=await crypto.subtle.importKey('raw',encoder.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const material=await crypto.subtle.sign('HMAC',hmac,encoder.encode(password));
 const key=await crypto.subtle.importKey('raw',material,'PBKDF2',false,['deriveBits']);
 return salt+':'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256));
}
export async function verifyPassword(password:string,record:string){
 if(!record||!env.SIMA_PASSWORD_PEPPER)return false;const [salt,expected]=record.split(':');if(!salt||!expected)return false;
 const actual=(await passwordRecord(password,salt)).split(':')[1];let difference=actual.length^expected.length;for(let i=0;i<actual.length;i++)difference|=actual.charCodeAt(i)^(expected.charCodeAt(i)||0);return difference===0;
}
export async function verifyMaster(password:string){return verifyPassword(password,env.SIMA_MASTER_PASSWORD_HASH||'');}
export async function sessionUser(raw:string){const token=cookieValue(raw,sessionCookie);if(!/^[a-f0-9]{64}$/.test(token)||!env.DB)return null;
 const row=await env.DB.prepare('SELECT user_id,email,name FROM sima_login_sessions WHERE token_hash=? AND expires_at>?').bind(await hash(token),Date.now()).first<{user_id:string,email:string,name:string}>();
 if(!row)return null;const account=row.user_id.startsWith('password:')?await env.DB.prepare('SELECT email_verified FROM sima_login_accounts WHERE id=?').bind(row.user_id).first<{email_verified:number}>():null;
 return {userId:row.user_id,email:row.email,displayName:row.name,fullName:row.name,emailVerified:row.user_id.startsWith('password:')?!!account?.email_verified:true};
}
export async function createSession(email:string,name:string,fallbackId:string,matchExisting=true){
 if(!env.DB)throw Error('Sign-in storage unavailable');
 // Reuse a single existing verified email identity; never merge ambiguous accounts.
 const matches=await env.DB.prepare("SELECT id FROM sima_hub_users WHERE lower(email)=? AND id NOT LIKE 'password:%' LIMIT 2").bind(email.toLowerCase()).all<{id:string}>();
 const userId=matchExisting&&matches.results.length===1?matches.results[0].id:fallbackId,token=randomToken();
 await env.DB.prepare('INSERT INTO sima_login_sessions(token_hash,user_id,email,name,expires_at) VALUES(?,?,?,?,?)').bind(await hash(token),userId,email.toLowerCase(),name,Date.now()+28800000).run();
 await env.DB.prepare('INSERT INTO sima_hub_audit(id,actor_id,action,target,reason,at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),userId,'auth:login',userId,'Verified native sign-in',new Date().toISOString()).run();
 await env.DB.prepare('DELETE FROM sima_login_sessions WHERE expires_at<?').bind(Date.now()).run();return cookie(sessionCookie,token);
}
export async function throttle(request:Request){
 if(!env.DB)return false;const key=await hash('login:'+request.headers.get('cf-connecting-ip')+':'+Math.floor(Date.now()/900000));
 const row=await env.DB.prepare('INSERT INTO sima_login_attempts(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(key,Date.now()+900000).first<{attempts:number}>();
 await env.DB.prepare('DELETE FROM sima_login_attempts WHERE expires_at<?').bind(Date.now()).run();return !!row&&row.attempts<=10;
}
