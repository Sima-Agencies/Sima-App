// Destination: app/api/finance/bank-link/callback/route.ts
import { readBoundedBytes } from '../../../../../lib/request-security';
import { readBanklinkDelivery } from '../../../../../lib/banklink-provider';
import { bankConfig, bankPreviewRows, bankResponse, day, readBankStage, stagePrefix,
  writeBankStage } from '../../../../../lib/bank-link-state';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const config = bankConfig();
  if (!config) return bankResponse({ error: 'Provider unavailable.' }, 503);
  let raw: Uint8Array;
  try { raw = await readBoundedBytes(request, 3_000_000); }
  catch { return bankResponse({ error: 'Invalid event size.' }, 413); }
  let delivery: Awaited<ReturnType<typeof readBanklinkDelivery>>;
  try { delivery = await readBanklinkDelivery(config.secret, request.headers, new Uint8Array(raw).buffer); }
  catch { return bankResponse({ error: 'Invalid bank delivery.' }, 400); }
  if (delivery.kind !== 'access' || !/^[a-f0-9]{64}\.[a-f0-9-]{36}$/.test(delivery.reference)) return bankResponse({ received: true });
  const slot = stagePrefix + delivery.reference.split('.')[0];
  try {
    const { stage, etag } = await readBankStage(config.bucket, slot);
    if (stage?.state === 'starting' && stage.reference === delivery.reference && stage.expires > Date.now()) return bankResponse({ error: 'Retry delivery.' }, 503);
    if (!stage || stage.state !== 'pending' || stage.expires <= Date.now() ||
        stage.reference !== delivery.reference || stage.requestId !== delivery.requestId) return bankResponse({ received: true });
    const oversized = delivery.transactions.length > 2000;
    const preview = oversized ? {} : await bankPreviewRows(delivery.transactions);
    const saved = await writeBankStage(config.bucket, slot, {
      state: oversized ? 'oversized' : 'ready', reference: stage.reference, requestId: stage.requestId,
      expires: Date.now() + day, ...preview,
    }, etag);
    if (!saved) {
      const latest = (await readBankStage(config.bucket, slot)).stage;
      if (latest?.reference === stage.reference && latest.state === 'pending') return bankResponse({ error: 'Retry delivery.' }, 503);
    }
    return bankResponse({ received: true });
  } catch { return bankResponse({ error: 'Retry delivery.' }, 503); }
}
