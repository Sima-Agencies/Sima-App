import { verifyDocumentCode } from '../../../lib/document-signatures';

export async function POST(request: Request) {
  const headers = {'Cache-Control':'no-store'};
  const invalid = () => Response.json({error:'Send a QR code and, optionally, the SHA-256 digest of the original file.'},{status:400,headers});
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return invalid();
  if (Number(request.headers.get('content-length')) > 12000 || !request.body) return invalid();
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 12000) { await reader.cancel(); return invalid(); }
      text += decoder.decode(value,{stream:true});
    }
    const body = JSON.parse(text + decoder.decode());
    if (!body || typeof body.code !== 'string' || body.code.length > 6000 ||
      (body.sha256 !== undefined && (typeof body.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(body.sha256)))) return invalid();
    return Response.json(await verifyDocumentCode(body.code, body.sha256), {headers});
  } catch { return invalid(); }
}
