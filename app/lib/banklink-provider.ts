// Server-only Banklink v1 integration. See https://docs.banklink.co.za/api
const endpoint = "https://api.banklink.co.za/v1";
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const isoDay = /^\d{4}-\d{2}-\d{2}$/;
const utf8 = new TextEncoder();

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Banklink returned an unexpected response.");
  }
  return value as Record<string, unknown>;
}

export type BanklinkRequestKind = "access" | "link";

export interface HostedBanklinkRequest {
  kind: BanklinkRequestKind;
  // Generate server-side and persist against the signed-in workspace before redirecting.
  reference: string;
  // Supply from server configuration, never from client input.
  webhookUrl: string;
  redirectUrl: string;
  dateFrom: string;
  dateTo: string;
  expiresAt?: string;
}

async function providerRequest(apiKey: string, path: string, init: RequestInit = {}) {
  if (!apiKey) throw new Error("Banklink is not configured.");
  const response = await fetch(endpoint + path, {
    ...init,
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  const body = object(await response.json().catch(() => ({})));
  if (!response.ok) {
    const error = body.error && typeof body.error === "object" ? object(body.error) : {};
    const code = typeof error.code === "string" && /^[a-z_]{1,64}$/.test(error.code)
      ? error.code : "provider_error";
    throw new Error("Banklink request failed (" + response.status + ", " + code + ").");
  }
  return body;
}

// Persistent requests save credentials at Banklink for subsequent syncs. One-off
// access requests fetch once and deliver the results without retaining them there.
export async function createBanklinkRequest(apiKey: string, input: HostedBanklinkRequest) {
  if (!input.reference.trim() || input.reference.length > 200 ||
      !isoDay.test(input.dateFrom) || !isoDay.test(input.dateTo) || input.dateFrom > input.dateTo) {
    throw new Error("Invalid bank-link reference or date range.");
  }
  const persistent = input.kind === "link";
  const body = await providerRequest(apiKey, persistent ? "/link-requests" : "/access-requests", {
    method: "POST",
    body: JSON.stringify({
      reference: input.reference,
      destinations: [{ type: "webhook", url: input.webhookUrl }],
      redirect_url: input.redirectUrl,
      ...(input.expiresAt ? { expires_at: input.expiresAt } : {}),
      return_options: { dateFrom: input.dateFrom, dateTo: input.dateTo },
      ...(persistent ? { save_data: true } : {}),
    }),
  });
  const data = object(body.data);
  if (typeof data.id !== "string" || !uuid.test(data.id) || data.reference !== input.reference ||
      data.status !== "pending" || typeof data.url !== "string" ||
      (data.kind !== undefined && data.kind !== input.kind)) {
    throw new Error("Banklink did not return a pending consent request.");
  }
  const url = new URL(data.url);
  if (url.protocol !== "https:" || url.username || url.password ||
      !(url.hostname === "banklink.co.za" || url.hostname.endsWith(".banklink.co.za"))) {
    throw new Error("Banklink returned an invalid consent address.");
  }
  return { requestId: data.id, url: url.href, reference: input.reference };
}

export interface BanklinkTransaction {
  id: string | null;
  accountNumber: string | null;
  date: string;
  description: string;
  direction: "debit" | "credit";
  amount: number;
  currency: string;
  reference: string | null;
}

function transaction(value: unknown): BanklinkTransaction {
  const row = object(value);
  if (typeof row.date !== "string" || !isoDay.test(row.date) ||
      typeof row.description !== "string" || typeof row.amount !== "number" ||
      !Number.isFinite(row.amount) || row.amount < 0 ||
      typeof row.currency !== "string" || !/^[A-Z]{3}$/.test(row.currency) ||
      (row.direction !== "debit" && row.direction !== "credit")) {
    throw new Error("Banklink sent an incomplete transaction.");
  }
  return {
    id: typeof row.id === "string" ? row.id : null,
    accountNumber: typeof row.account_number === "string" ? row.account_number : null,
    date: row.date, description: row.description, direction: row.direction,
    amount: row.amount, currency: row.currency,
    reference: typeof row.reference === "string" ? row.reference : null,
  };
}

// A redirect is only a display hint. Call with the original bytes, then match
// both requestId and reference against the workspace's server-side pending record.
// Commit transactions, request completion and delivery deduplication atomically.
export async function readBanklinkDelivery(secret: string, headers: Headers, rawBody: ArrayBuffer) {
  const fields = (headers.get("Banklink-Signature") || "").split(",").map(field => field.trim());
  const times = fields.filter(field => /^t=\d{1,12}$/.test(field));
  const time = times[0]?.slice(2);
  const signatures = fields.filter(field => /^v1=[a-f0-9]{64}$/i.test(field));
  if (!secret || times.length !== 1 || !time || Math.abs(Date.now() / 1000 - Number(time)) > 300 ||
      !signatures.length) throw new Error("Invalid Banklink signature.");
  const key = await crypto.subtle.importKey("raw", utf8.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const prefix = utf8.encode(time + ".");
  const message = new Uint8Array(prefix.length + rawBody.byteLength);
  message.set(prefix);
  message.set(new Uint8Array(rawBody), prefix.length);
  const verified = await Promise.all(signatures.map(field => {
    const pairs = field.slice(3).match(/../g)!;
    const digest = Uint8Array.from(pairs, pair => parseInt(pair, 16));
    return crypto.subtle.verify("HMAC", key, digest, message);
  }));
  if (!verified.includes(true)) throw new Error("Invalid Banklink signature.");

  const deliveryId = headers.get("Banklink-Delivery");
  const event = object(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(rawBody)));
  if (!deliveryId || !uuid.test(deliveryId) || event.event !== headers.get("Banklink-Event") ||
      (event.event !== "link_request.completed" && event.event !== "access_request.completed")) {
    throw new Error("Unexpected Banklink delivery.");
  }
  const kind = event.event === "link_request.completed" ? "link" : "access";
  const requestId = kind === "link" ? event.link_request_id : event.access_request_id;
  if (typeof requestId !== "string" || !uuid.test(requestId) || typeof event.reference !== "string" ||
      !event.reference || !Array.isArray(event.transactions)) {
    throw new Error("Incomplete Banklink completion notice.");
  }
  return {
    deliveryId, requestId, reference: event.reference, kind,
    transactions: event.transactions.map(transaction),
  };
}

// For an independently established, workspace-owned provider profile UUID only.
// The public webhook and return URL do not supply a bank profile UUID. For an
// ordinary hosted request use the signed webhook rows instead of GET /accounts.
export async function readBanklinkTransactions(apiKey: string, profileId: string, accountNumber: string, cursor?: string) {
  if (!uuid.test(profileId) || !accountNumber.trim()) throw new Error("A bound bank account is required.");
  const params = new URLSearchParams({ account_number: accountNumber, limit: "100" });
  if (cursor) params.set("cursor", cursor);
  const data = await providerRequest(apiKey, "/accounts/" + profileId + "/transactions?" + params);
  if (!Array.isArray(data.data) || !(data.cursor === null || typeof data.cursor === "string")) {
    throw new Error("Banklink returned an invalid transaction page.");
  }
  const rows = data.data.map(value => {
    const row = object(value);
    if (row.account_id !== profileId || row.account_number !== accountNumber) {
      throw new Error("Banklink returned a transaction for another account.");
    }
    return transaction(row);
  });
  return { transactions: rows, cursor: data.cursor };
}
