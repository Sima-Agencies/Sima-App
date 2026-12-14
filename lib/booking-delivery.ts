import {env} from 'cloudflare:workers';
import {emailConfigured,sendEmail} from './email-delivery';
import {deliverBookingEmails} from './email-outbox';

export async function bookingOwnerEmail(db:D1Database, workspace:string) {
  const account = await db.prepare(
    'SELECT email,email_verified FROM sima_login_accounts WHERE id=?',
  ).bind(workspace).first<{email:string;email_verified:number}>();
  if (account) return account.email_verified ? account.email : '';
  const hosted = await db.prepare('SELECT email FROM sima_hub_users WHERE id=?')
    .bind(workspace).first<{email:string}>();
  return hosted?.email || '';
}

export async function runBookingDelivery(booking?:string) {
  if (env.DB && emailConfigured()) await deliverBookingEmails(env.DB, {send:sendEmail}, Date.now(), booking);
}
