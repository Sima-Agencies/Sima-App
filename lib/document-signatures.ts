/** SIMA-Document v1. Only the deployment's enrolled issuer keys may authenticate a document. */
export type DocumentIssuer = {
  kid: string;
  issuer: string;
  name: string;
  publicKey: JsonWebKey;
};

export const documentIssuers: readonly DocumentIssuer[] = [];

type SignedDocument = {
  iss: string;
  documentId: string;
  documentType: 'payment-notice' | 'statement' | 'document';
  sha256: string;
  iat: number;
  exp?: number;
};

export type SignatureResult =
  | { status: 'unrecognised' | 'unknown-issuer' | 'invalid' | 'expired' | 'unavailable' }
  | { status: 'signed' | 'match' | 'mismatch'; issuer: string; id: string; type: SignedDocument['documentType'] };

function decodePart(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid encoding');
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const canonical = btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  if (value !== canonical) throw new Error('Invalid encoding');
  return bytes;
}

function readObject(encoded: string): Record<string, unknown> {
  const json: unknown = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(decodePart(encoded)));
  if (!json || typeof json !== 'object' || Array.isArray(json)) throw new Error('Invalid object');
  return json as Record<string, unknown>;
}

function isDigest(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

function hasClaims(value: Record<string, unknown>): boolean {
  return typeof value.iss === 'string' && typeof value.documentId === 'string' &&
    value.documentId.length > 0 && value.documentId.length <= 160 &&
    !/[\u0000-\u001f\u007f]/.test(value.documentId) &&
    ['payment-notice', 'statement', 'document'].includes(String(value.documentType)) &&
    isDigest(value.sha256) && Number.isSafeInteger(value.iat) && Number(value.iat) > 0 &&
    (value.exp === undefined || (Number.isSafeInteger(value.exp) && Number(value.exp) > Number(value.iat)));
}

export async function verifyDocumentCode(
  code: string,
  fileDigest?: string,
  issuers: readonly DocumentIssuer[] = documentIssuers,
  time = Math.floor(Date.now() / 1000),
): Promise<SignatureResult> {
  if (!code.startsWith('SIMA-DOC:')) return {status:'unrecognised'};
  const parts = code.slice(9).split('.');
  if (code.length > 6000 || parts.length !== 3 || (fileDigest !== undefined && !isDigest(fileDigest))) return {status:'invalid'};
  let header: Record<string, unknown>;
  let signature: Uint8Array<ArrayBuffer>;
  try {
    header = readObject(parts[0]);
    signature = decodePart(parts[2]);
    if (header.typ !== 'sima-doc+jws' || header.alg !== 'ES256' || typeof header.kid !== 'string' ||
        Object.keys(header).some(k => !['typ','alg','kid'].includes(k)) || signature.length !== 64) return {status:'invalid'};
  } catch { return {status:'invalid'}; }
  const trusted = issuers.find(({kid}) => kid === header.kid);
  if (!trusted) return {status:'unknown-issuer'};
  if (!globalThis.crypto?.subtle) return {status:'unavailable'};
  try {
    const key = await crypto.subtle.importKey('jwk',trusted.publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    const signingInput = new TextEncoder().encode(parts[0]+'.'+parts[1]);
    if (!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,signingInput)) return {status:'invalid'};
  } catch { return {status:'unavailable'}; }
  try {
    const payload = readObject(parts[1]);
    if (!hasClaims(payload) || payload.iss !== trusted.issuer || Number(payload.iat) > time + 60) return {status:'invalid'};
    if (payload.exp !== undefined && Number(payload.exp) <= time) return {status:'expired'};
    return {
      status: fileDigest === undefined ? 'signed' : (fileDigest === payload.sha256 ? 'match' : 'mismatch'),
      issuer:trusted.name, id:String(payload.documentId), type:payload.documentType as SignedDocument['documentType'],
    };
  } catch { return {status:'invalid'}; }
}

export async function digestDocument(file: File) {
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose an original file smaller than 25 MB.');
  if (!crypto.subtle) throw new Error('Open the secure HTTPS version of SIMA to compare the original.');
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
