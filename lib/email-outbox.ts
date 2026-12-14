import {formatDate} from './format.ts';

export type EmailMessage = {to:string; subject:string; text:string; idempotencyKey?:string};
export interface EmailSender {send(message:EmailMessage):Promise<void>}

type DeliveryRow = {
  id:string; workspace_id:string; kind:'booking_owner'|'booking_client'; to:string;
  subject:string; body_ref:string; attempts:number;
};

const MAX_ATTEMPTS = 6;
const LEASE_MS = 60_000;

export function retryAt(attempt:number, now:number) {
  return attempt >= MAX_ATTEMPTS ? null : now + Math.min(6 * 60, 5 * 2 ** (attempt - 1)) * 60_000;
}

export function enqueueBookingEmail(
  db:D1Database, workspace:string, booking:string, kind:DeliveryRow['kind'], recipient:string, now:number,
) {
  const isOwner = kind === 'booking_owner';
  return db.prepare(`INSERT OR IGNORE INTO email_outbox
    (id,workspace_id,kind,"to",subject,body_ref,status,next_attempt_at,last_error)
    SELECT ?,?,?,?,?,?,?,?,? FROM sima_bookings WHERE id=? AND workspace_id=?`).bind(
    `${booking}:${kind}`, workspace, kind, recipient,
    isOwner ? 'New online booking' : 'Your booking is confirmed', booking,
    recipient ? 'pending' : 'skipped', recipient ? now : null,
    recipient ? '' : isOwner ? 'The workspace owner needs a verified account email.' : 'No email address was supplied.',
    booking, workspace,
  );
}

export async function deliverBookingEmails(db:D1Database, sender:EmailSender, now=Date.now(), booking?:string) {
  const scope = booking ? ' AND body_ref=?' : '';
  const candidates = await db.prepare(`SELECT id,workspace_id,kind,"to",subject,body_ref,attempts
    FROM email_outbox WHERE status IN ('pending','sending') AND next_attempt_at<=?${scope}
    ORDER BY next_attempt_at LIMIT 12`).bind(now, ...(booking ? [booking] : [])).all<DeliveryRow>();
  await Promise.all(candidates.results.map(async row => {
    const lease = crypto.randomUUID();
    const claimed = await db.prepare(`UPDATE email_outbox SET status='sending',lease_id=?,
      next_attempt_at=? WHERE id=? AND status IN ('pending','sending') AND next_attempt_at<=?`)
      .bind(lease, now + LEASE_MS, row.id, now).run();
    if (!claimed.meta.changes) return;
    const attempt = row.attempts + 1;
    let error = '';
    let retryable = true;
    try {
      const appointment = await db.prepare(`SELECT b.name,b.service,b.start_at,b.end_at,b.email,b.phone,b.status,
        json_extract(w.data,'$.brand.business') AS business
        FROM sima_bookings b LEFT JOIN sima_workspaces w ON w.user_id=b.workspace_id
        WHERE b.id=? AND b.workspace_id=?`).bind(row.body_ref,row.workspace_id).first<{
          name:string;service:string;start_at:string;end_at:string;email:string;phone:string;status:string;business:string|null;
        }>();
      if (!appointment || appointment.status !== 'booked') {
        retryable = false;
        error = 'The booking is no longer active.';
      } else {
        const business = appointment.business || 'SIMA Business Hub';
        const details = [
          `Reference: ${row.body_ref.slice(0,8).toUpperCase()}`,
          `Service: ${appointment.service}`,
          `When: ${formatDate(appointment.start_at.slice(0,10))}, ${appointment.start_at.slice(11)}–${appointment.end_at.slice(11)} SAST`,
        ];
        const isOwner = row.kind === 'booking_owner';
        const lines = isOwner
          ? [`${appointment.name} booked with ${business}.`, ...details, `Contact: ${appointment.email || appointment.phone}`]
          : [`Hello ${appointment.name}, your booking with ${business} is confirmed.`, ...details];
        await sender.send({to:row.to,subject:row.subject,text:lines.join('\n'),idempotencyKey:row.id});
      }
    } catch (cause) {
      retryable = !(cause && typeof cause === 'object' && 'retryable' in cause && cause.retryable === false);
      error = cause instanceof Error ? cause.message.slice(0,180) : 'Email could not be submitted.';
    }
    const next = error && retryable ? retryAt(attempt, now) : null;
    await db.prepare(`UPDATE email_outbox SET status=?,attempts=?,next_attempt_at=?,last_error=?,sent_at=?,lease_id=NULL
      WHERE id=? AND lease_id=?`).bind(
      error ? (next ? 'pending' : 'failed') : 'accepted', attempt, next, error, error ? null : now, row.id, lease,
    ).run();
  }));
}
