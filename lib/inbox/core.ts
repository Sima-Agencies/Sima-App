import {z} from 'zod';

export const mailboxProvider = z.enum(['gmail','outlook']);
export type MailboxProvider = z.infer<typeof mailboxProvider>;
export type InboxSource = MailboxProvider | 'whatsapp';
export const mailboxSettings = z.object({
  folder:z.string().trim().max(200).default(''),
  senders:z.string().max(1500).transform(value=>value.toLowerCase().split(/[\s,;]+/).filter(Boolean))
    .pipe(z.array(z.string().regex(/^[a-z\d._+%-]+(?:@[a-z\d.-]+)?$/i)).max(30)),
  days:z.number().int().min(1).max(30).default(14),
  retention:z.number().int().min(7).max(90).default(30),
});
export type MailboxSettings = z.output<typeof mailboxSettings>;
export const DAY = 86_400_000;
export type Inbound = {
  providerId:string; thread:string; sender:string; subject:string; text:string;
  attachments:string[]; url:string; at:number; media?:string;
};

export function encodeBytes(bytes:Uint8Array) {
  return btoa(Array.from(bytes,value=>String.fromCharCode(value)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function decodeBytes(value:string) {
  const standard=value.replaceAll('-','+').replaceAll('_','/');
  return Uint8Array.from(atob(standard.padEnd(Math.ceil(standard.length/4)*4,'=')),char=>char.charCodeAt(0));
}
const encoder=new TextEncoder();
export const randomCode=()=>encodeBytes(crypto.getRandomValues(new Uint8Array(32)));
export const sha256=async(value:string)=>encodeBytes(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))));
async function encryptionKey(value:string) {
  const decoded=decodeBytes(value);
  if(decoded.length!==32)throw Error('invalid_encryption_key');
  return crypto.subtle.importKey('raw',decoded,'AES-GCM',false,['encrypt','decrypt']);
}
export async function encryptSecret(key:string,value:string,scope:string) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const secret=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(scope)},await encryptionKey(key),encoder.encode(value));
  return {ciphertext:encodeBytes(new Uint8Array(secret)),iv:encodeBytes(iv)};
}
export async function decryptSecret(key:string,ciphertext:string,iv:string,scope:string) {
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decodeBytes(iv),additionalData:encoder.encode(scope)},await encryptionKey(key),decodeBytes(ciphertext));
  return new TextDecoder().decode(bytes);
}
export async function verifyMetaSignature(secret:string,signature:string,body:Uint8Array<ArrayBuffer>) {
  if(!/^sha256=[a-f\d]{64}$/i.test(signature))return false;
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const bytes=Uint8Array.from(signature.slice(7).match(/../g)||[],pair=>parseInt(pair,16));
  return crypto.subtle.verify('HMAC',key,bytes,body);
}
export function senderAllowed(sender:string,settings:MailboxSettings) {
  if(!settings.senders.length)return true;
  const normal=sender.toLowerCase();
  return settings.senders.some(value=>normal===value||normal.endsWith('@'+value));
}
export function cleanExcerpt(value:string) {
  return value.replace(/\0/g,'').replace(/\r\n/g,'\n').trim().slice(0,2500);
}
export function emailAddress(raw:string) {
  return (raw.match(/[a-z\d._+%-]+@[a-z\d.-]+\.[a-z]{2,}/i)?.[0]||'').toLowerCase();
}
export function safeProviderLink(source:InboxSource,value:string) {
  try {
    const url=new URL(value);
    const expected=source==='gmail'?['mail.google.com']:source==='outlook'?['outlook.office.com','outlook.office365.com','outlook.live.com']:[];
    return url.protocol==='https:'&&expected.includes(url.hostname)&&!url.username&&!url.password?url.href:'';
  }catch{return '';}
}
