import {env} from 'cloudflare:workers';

export type EmailMessage={to:string;subject:string;text:string};
export interface EmailSender {send(message:EmailMessage):Promise<void>}
export function emailSender():EmailSender|null{
 if(!env.EMAIL_API_KEY||!env.EMAIL_FROM)return null;
 return {async send(message){
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.EMAIL_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.EMAIL_FROM,to:[message.to],subject:message.subject,text:message.text}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Email delivery failed. Please try again later.');
 }};
}
