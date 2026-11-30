import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { findClaim } from '../../../../lib/project-claim';
import { isSameOrigin, readBoundedJson } from '../../../../lib/request-security';
import { passwordRecord, throttle } from '../../../../lib/native-login';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const user = await getChatGPTUser();
  if (!isSameOrigin(request) || user?.emailVerified !== true) return Response.json({ error: 'Sign in using your verified email.' }, { status: 403 });
  const grant = await findClaim((await params).token);
  if (!grant || grant.email.toLowerCase() !== user.email.toLowerCase()) return Response.json({ error: 'This invitation is unavailable for your email.' }, { status: 403 });
  try {
    if (!await throttle(request)) return Response.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
    const password = z.object({ password: z.string().min(12).max(128), confirm: z.string().max(128) })
      .refine(fields => fields.password === fields.confirm).parse(await readBoundedJson(request, 2048)).password;
    const result = await env.DB!.prepare('INSERT OR IGNORE INTO sima_login_accounts(id,email,name,password_hash,email_verified,created_at) VALUES(?,?,?,?,1,?)')
      .bind(user.userId, user.email.toLowerCase(), user.displayName.slice(0, 120), await passwordRecord(password), new Date().toISOString()).run();
    if (!result.meta.changes) return Response.json({ error: 'This account already has a password. Continue to your Business Hub.' }, { status: 409 });
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Use a matching password of at least 12 characters.' }, { status: 400 });
  }
}
