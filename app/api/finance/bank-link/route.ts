// Destination: app/api/finance/bank-link/route.ts
import { z } from 'zod';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { isSameOrigin, readBoundedJson } from '../../../../lib/request-security';
import { resolveWorkspace } from '../../../../lib/workspace-access';
import { createBanklinkRequest } from '../../../../lib/banklink-provider';
import { bankConfig, bankResponse, bankStageSummary, day, readBankStage, stagePrefix,
  workspaceBankSlot, writeBankStage, type BankStage } from '../../../../lib/bank-link-state';

export const dynamic = 'force-dynamic';
const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start'), consent: z.literal(true), days: z.union([z.literal(7), z.literal(30)]) }).strict(),
  z.object({ action: z.literal('discard'), reference: z.string().max(130) }).strict(),
]);

async function handle(request: Request, mutate: boolean) {
  if (mutate && !isSameOrigin(request)) return bankResponse({ error: 'Open banking from your SIMA workspace.' }, 403);
  const user = await getChatGPTUser();
  if (!user) return bankResponse({ error: 'Sign in to open banking.' }, 401);
  try {
    const access = await resolveWorkspace(request, user);
    if (access.demo || !['owner', 'editor'].includes(access.role)) return bankResponse({ error: 'Bank linking requires an editable business workspace.' }, 403);
    const config = bankConfig();
    if (!config) return bankResponse({ state: 'unavailable', message: 'Bank linking is awaiting provider setup. You can import a bank CSV below.' }, mutate ? 503 : 200);
    const slot = await workspaceBankSlot(access.key);
    const { stage, etag } = await readBankStage(config.bucket, slot);
    const current = bankStageSummary(stage);
    if (!mutate) {
      if (stage && stage.expires <= Date.now() && stage.state !== 'closed') {
        await writeBankStage(config.bucket, slot, { state: 'closed', reference: stage.reference, expires: Date.now() }, etag);
      }
      return bankResponse(current);
    }
    const action = actionSchema.safeParse(await readBoundedJson(request, 1024));
    if (!action.success) return bankResponse({ error: 'Choose a date range and confirm bank access.' }, 400);
    if (action.data.action === 'discard') {
      if (!stage || stage.reference !== action.data.reference) return bankResponse({ error: 'The bank preview has changed. Refresh it.' }, 409);
      const closed = await writeBankStage(config.bucket, slot, { state: 'closed', reference: stage.reference, expires: Date.now() }, etag);
      return closed ? bankResponse({ state: 'idle' }) : bankResponse({ error: 'The bank preview has changed. Refresh it.' }, 409);
    }
    if (current.state !== 'idle') return bankResponse(current);
    const now = Date.now();
    const reference = slot.slice(stagePrefix.length) + '.' + crypto.randomUUID();
    const pending: BankStage = { state: 'starting', reference, expires: now + 90_000 };
    const reservation = await writeBankStage(config.bucket, slot, pending, etag);
    if (!reservation) return bankResponse({ error: 'Another bank request is starting. Refresh the preview.' }, 409);
    const redirect = new URL('/business', config.origin);
    redirect.searchParams.set('view', 'finance');
    redirect.searchParams.set('tab', 'Banking');
    const selected = new URL(request.url).searchParams.get('workspace');
    if (selected) redirect.searchParams.set('workspace', selected);
    try {
      const hosted = await createBanklinkRequest(config.key, {
        kind: 'access', reference, webhookUrl: config.origin + '/api/finance/bank-link/callback',
        redirectUrl: redirect.href, dateFrom: new Date(now - (action.data.days - 1) * day).toISOString().slice(0, 10),
        dateTo: new Date(now).toISOString().slice(0, 10), expiresAt: new Date(now + 30 * 60_000).toISOString(),
      });
      const next: BankStage = { state: 'pending', reference, requestId: hosted.requestId, url: hosted.url, expires: now + day };
      if (!await writeBankStage(config.bucket, slot, next, reservation.etag)) return bankResponse({ error: 'This consent request was superseded. Refresh the preview.' }, 409);
      return bankResponse(bankStageSummary(next));
    } catch {
      await writeBankStage(config.bucket, slot, { state: 'closed', reference, expires: now }, reservation.etag);
      return bankResponse({ error: 'Banklink could not open consent. Try again or use a statement CSV.' }, 502);
    }
  } catch (error) {
    if (error instanceof Error && ['suspended', 'forbidden'].includes(error.message)) return bankResponse({ error: 'Access to this workspace is unavailable.' }, 403);
    if (error instanceof SyntaxError || (error instanceof Error && ['invalid_json', 'payload_too_large'].includes(error.message))) return bankResponse({ error: 'Invalid bank link request.' }, 400);
    return bankResponse({ error: 'Banking is temporarily unavailable.' }, 503);
  }
}
export function GET(request: Request) { return handle(request, false); }
export function POST(request: Request) { return handle(request, true); }
