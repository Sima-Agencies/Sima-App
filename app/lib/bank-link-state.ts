// Private staging holds one consent request per workspace. Apply a two-day
// R2 expiry lifecycle rule to banklink-previews/ for physical cleanup of inactive workspaces.
import { env } from 'cloudflare:workers';
import { bankTransactionSchema, type BankTransaction } from './reconciliation';
import type { BanklinkTransaction } from './banklink-provider';

export const stagePrefix = 'banklink-previews/';
export const day = 86_400_000;
const settings = env as typeof env & {
  BANKLINK_API_KEY?: string;
  BANKLINK_WEBHOOK_SECRET?: string;
  BANKLINK_PUBLIC_ORIGIN?: string;
};

export function bankConfig() {
  let origin: URL;
  try { origin = new URL(settings.BANKLINK_PUBLIC_ORIGIN || ''); } catch { return null; }
  if (!settings.BUCKET || !settings.BANKLINK_API_KEY?.startsWith('sk_live_') ||
      !settings.BANKLINK_WEBHOOK_SECRET || origin.protocol !== 'https:' ||
      origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) return null;
  return { bucket: settings.BUCKET, key: settings.BANKLINK_API_KEY, secret: settings.BANKLINK_WEBHOOK_SECRET, origin: origin.origin };
}

export type BankStage = {
  state: 'starting' | 'pending' | 'ready' | 'closed' | 'oversized';
  reference: string;
  requestId?: string;
  url?: string;
  expires: number;
  rows?: BankTransaction[];
  excluded?: number;
};

export function bankResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function hash(value: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export async function workspaceBankSlot(workspaceKey: string) {
  return stagePrefix + await hash('sima-banklink-workspace:' + workspaceKey);
}

export async function readBankStage(bucket: R2Bucket, slot: string) {
  const item = await bucket.get(slot);
  if (!item) return { stage: null, etag: undefined };
  return { stage: await item.json<BankStage>(), etag: item.etag };
}

// A stale callback or open tab must never overwrite a newer consent request.
export function writeBankStage(bucket: R2Bucket, slot: string, stage: BankStage, previousEtag?: string) {
  return bucket.put(slot, JSON.stringify(stage), {
    onlyIf: previousEtag ? { etagMatches: previousEtag } : { etagDoesNotMatch: '*' },
    httpMetadata: { contentType: 'application/json', cacheControl: 'no-store' },
  });
}

export function bankStageSummary(stage: BankStage | null) {
  if (!stage || stage.expires <= Date.now() || stage.state === 'closed') return { state: 'idle' };
  if (stage.state === 'ready') return { state: 'ready', reference: stage.reference, rows: stage.rows || [], excluded: stage.excluded || 0 };
  return { state: stage.state, reference: stage.reference, ...(stage.state === 'pending' ? { url: stage.url } : {}) };
}

// Carry the provider's identity into a stable local ID without exposing account numbers.
export async function bankPreviewRows(transactions: BanklinkTransaction[]) {
  const createdAt = new Date().toISOString();
  const occurrences = new Map<string, number>();
  const seen = new Set<string>();
  const rows: BankTransaction[] = [];
  let excluded = 0;
  for (const transaction of transactions) {
    const { id, accountNumber, date, description, direction, amount, currency, reference } = transaction;
    if (currency !== 'ZAR' || amount === 0) { excluded++; continue; }
    const identity = id ? JSON.stringify([accountNumber, id]) :
      JSON.stringify([accountNumber, date, description, direction, amount, currency, reference]);
    const index = (occurrences.get(identity) || 0) + 1;
    occurrences.set(identity, index);
    const rowId = 'banklink-' + await hash(id ? identity : identity + '#' + index);
    if (seen.has(rowId)) continue;
    const parsed = bankTransactionSchema.safeParse({
      id: rowId, date, description, amount: direction === 'debit' ? -amount : amount,
      reference: reference || '', source: 'bank-link', createdAt,
    });
    if (!parsed.success) { excluded++; continue; }
    seen.add(rowId);
    rows.push(parsed.data);
  }
  return { rows, excluded };
}
