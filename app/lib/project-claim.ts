import { and, eq } from 'drizzle-orm';
import { getDb } from '../db';
import { hubAccounts, invoiceShares, workspaceAccess } from '../db/schema';
import { tokenHash } from './share-token';

export async function findClaim(token: string) {
  if (!/^[a-f0-9-]{72}$/.test(token)) return null;
  const db = getDb();
  const [invite] = await db.select().from(invoiceShares).where(eq(invoiceShares.tokenHash, await tokenHash(token))).limit(1);
  if (!invite || !invite.invoiceId.startsWith('claim:') || invite.revoked || invite.expiresAt <= new Date().toISOString()) return null;
  const [grant] = await db.select().from(workspaceAccess).where(and(eq(workspaceAccess.id, invite.invoiceId.slice(6)), eq(workspaceAccess.workspaceId, invite.workspaceId), eq(workspaceAccess.role, 'owner'))).limit(1);
  const [account] = await db.select().from(hubAccounts).where(eq(hubAccounts.workspaceId, invite.workspaceId)).limit(1);
  return grant && account?.state !== 'suspended' ? grant : null;
}
