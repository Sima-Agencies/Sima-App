import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {createHash} from 'node:crypto';
import {env} from '@sima/runtime';
export type SimaUser={userId:string,displayName:string,email:string,fullName:string|null};
export const sessionCookie=process.env.NODE_ENV==='production'?'__Host-sima_session':'sima_session';
export const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function safeReturn(value:string){if(!value.startsWith('/')||value.startsWith('//')||value.includes('\\'))return '/';try{const u=new URL(value,'https://sima.local');return u.origin==='https://sima.local'&&!/^\/(login|logout|api\/auth)/.test(u.pathname)?u.pathname+u.search+u.hash:'/';}catch{return '/';}}
export async function getSimaUser():Promise<SimaUser|null>{const token=(await cookies()).get(sessionCookie)?.value;if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const row=await env.DB.prepare('SELECT u.id,u.email,u.name FROM sima_auth_sessions s JOIN sima_auth_users u ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?').bind(hash(token),Date.now()).first<{id:string,email:string,name:string}>();return row?{userId:row.id,email:row.email,displayName:row.name,fullName:row.name}:null;}
export async function requireSimaUser(returnTo:string){const user=await getSimaUser();if(user)return user;redirect(simaSignInPath(returnTo));}
export const simaSignInPath=(returnTo:string)=>'/login?return_to='+encodeURIComponent(safeReturn(returnTo));
export const simaSignOutPath=()=>'/logout';
