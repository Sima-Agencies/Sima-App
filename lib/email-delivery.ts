import {env} from 'cloudflare:workers';
import type {EmailMessage, EmailSender} from './email-outbox';

export function emailConfigured() {
  return Boolean(env.EMAIL_API_KEY && env.EMAIL_FROM);
}

export function emailSender():EmailSender | null {
  const {EMAIL_API_KEY: apiKey, EMAIL_FROM: from} = env;
  if (!apiKey || !from) return null;
  return {async send(message) {
    const headers:Record<string,string> = {Authorization:'Bearer '+apiKey, 'Content-Type':'application/json'};
    if (message.idempotencyKey) headers['Idempotency-Key'] = message.idempotencyKey;
    const response = await fetch('https://api.resend.com/emails', {
      method:'POST', headers,
      body:JSON.stringify({from,to:[message.to],subject:message.subject,text:message.text}),
      signal:AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      const retryable = response.status >= 500 || [408,409,429].includes(response.status);
      throw Object.assign(Error(`Email provider rejected the request (HTTP ${response.status}).`), {retryable});
    }
  }};
}

export async function sendEmail(message:EmailMessage) {
  const sender = emailSender();
  if (!sender) throw Error('Email delivery needs configuration.');
  await sender.send(message);
}
