// Stored-workspace codec.
//
// A business's whole workspace is saved as one database row, and Cloudflare D1
// limits a row to 2 MB. Invoices, quotes and other snapshots each keep a copy
// of the brand, so a single embedded logo was repeated once per document and
// saving failed after a handful of invoices.
//
// When saving, every embedded image (data: URL) that appears more than once is
// stored a single time in a `__media` list and each copy is replaced by a short
// short marker. When reading, `expandStoredWorkspace` puts the images
// back before validation, so the rest of the app always sees the full values.
// Rows saved before this change contain no markers and are read unchanged.

export const MEDIA_KEY = '__media';
// The NUL prefix cannot be typed into any form field, so markers never clash with user text.
const MEDIA_PREFIX = '\u0000media:';
const MEDIA_REF = /^\u0000media:(\d{1,5})$/;
const MIN_SHARED_LENGTH = 1024;

/** Largest stored row we write; D1's hard limit is 2,000,000 bytes. */
export const MAX_STORED_WORKSPACE_BYTES = 1_900_000;

export class WorkspaceTooLargeError extends Error {
  readonly bytes: number;
  constructor(bytes: number) {
    super('workspace_too_large');
    this.bytes = bytes;
  }
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function walk(value: Json, visit: (text: string) => string): Json {
  if (typeof value === 'string') return visit(value);
  if (Array.isArray(value)) return value.map(item => walk(item, visit));
  if (value && typeof value === 'object') {
    const out: { [key: string]: Json } = {};
    for (const [key, item] of Object.entries(value)) out[key] = walk(item, visit);
    return out;
  }
  return value;
}

const isSharedImage = (text: string) => text.length >= MIN_SHARED_LENGTH && text.startsWith('data:');

/** Replaces repeated embedded images with references to one stored copy. */
export function compactWorkspace(data: unknown): Json {
  const source = JSON.parse(JSON.stringify(data)) as Json;
  if (!source || typeof source !== 'object' || Array.isArray(source)) return source;
  const counts = new Map<string, number>();
  walk(source, text => {
    if (isSharedImage(text)) counts.set(text, (counts.get(text) || 0) + 1);
    return text;
  });
  const media: string[] = [];
  const index = new Map<string, number>();
  for (const [text, count] of counts) {
    if (count < 2) continue;
    index.set(text, media.length);
    media.push(text);
  }
  if (!media.length) return source;
  const compacted = walk(source, text => {
    const at = index.get(text);
    return at === undefined ? text : MEDIA_PREFIX + at;
  }) as { [key: string]: Json };
  return { ...compacted, [MEDIA_KEY]: media };
}

/** Restores images that `compactWorkspace` replaced with references. */
export function expandStoredWorkspace(data: unknown): unknown {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
  const record = data as { [key: string]: Json };
  const media = record[MEDIA_KEY];
  if (!Array.isArray(media)) return data;
  const rest = { ...record };
  delete rest[MEDIA_KEY];
  return walk(rest, text => {
    const match = MEDIA_REF.exec(text);
    if (!match) return text;
    const image = media[Number(match[1])];
    return typeof image === 'string' ? image : '';
  });
}

/** Serialises a workspace for the database, refusing rows D1 cannot store. */
export function serializeWorkspace(data: unknown): string {
  const text = JSON.stringify(compactWorkspace(data));
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_STORED_WORKSPACE_BYTES) throw new WorkspaceTooLargeError(bytes);
  return text;
}
