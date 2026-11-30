import { eq } from 'drizzle-orm';
import { getDb } from '../../../../db';
import { hubAccounts, invoiceShares } from '../../../../db/schema';
import { acceptQuote } from '../../../../lib/job-workflow';
import { isSameOrigin } from '../../../../lib/request-security';
import { tokenHash } from '../../../../lib/share-token';
import { quoteSchema, workspaceSchema } from '../../../../lib/workspace';
import { workspaceRepository } from '../../../../lib/workspace/workspace-repository';
import { getChatGPTUser } from '../../../chatgpt-auth';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const user = await getChatGPTUser();
  if (!isSameOrigin(request) || user?.emailVerified !== true) return Response.json({ error: 'Sign in with the verified customer email.' }, { status: 403 });
  const { token } = await params;
  if (!/^[a-f0-9-]{72}$/.test(token)) return Response.json({ error: 'Quotation unavailable.' }, { status: 404 });
  const db = getDb();
  try {
    const [link] = await db.select().from(invoiceShares).where(eq(invoiceShares.tokenHash, await tokenHash(token))).limit(1);
    if (!link || !link.invoiceId.startsWith('quote:') || link.revoked || link.expiresAt <= new Date().toISOString()) throw Error('Quotation link unavailable.');
    const snapshot = quoteSchema.parse(JSON.parse(link.data));
    if (snapshot.customerSnapshot?.email.toLowerCase() !== user.email.toLowerCase()) return Response.json({ error: 'Only the customer on the quotation can accept it.' }, { status: 403 });
    const [account] = await db.select().from(hubAccounts).where(eq(hubAccounts.workspaceId, link.workspaceId)).limit(1);
    if (account?.state === 'suspended') throw Error('Quotation unavailable.');
    for (let attempt = 0; attempt < 3; attempt++) {
      const [row] = await workspaceRepository.findById(link.workspaceId);
      if (!row) throw Error('Quotation unavailable.');
      const data = workspaceSchema.parse(JSON.parse(row.data));
      const quote = data.quotes.find(item => item.id === snapshot.id && item.id === link.invoiceId.slice(6));
      if (!quote || quote.documentType === 'proforma' || quote.details?.voided || !['sent', 'accepted'].includes(quote.status)) throw Error('This quotation is no longer open.');
      if (quote.status === 'sent' && quote.validUntil && quote.validUntil.slice(0, 10) < new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })) throw Error('This quotation has expired.');
      if (JSON.stringify({ ...quote, status: snapshot.status }) !== JSON.stringify(snapshot)) throw Error('The quotation changed. Ask the sender for a current link.');
      const accepted = acceptQuote(data, quote.id).data;
      const [saved] = await workspaceRepository.save(link.workspaceId, row.revision, JSON.stringify(accepted), new Date().toISOString());
      if (saved) return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return Response.json({ error: 'The workspace changed. Please try again.' }, { status: 409 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Unable to accept the quotation.' }, { status: 400 });
  }
}
