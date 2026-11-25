import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db';
import { hubAccounts, invoiceShares, privateFiles } from '../db/schema';
import { restrictedFileIds } from './admin-insights';
import { tokenHash } from './share-token';
import { workspaceRepository } from './workspace/workspace-repository';
import { workspaceSchema, type Workspace } from './workspace';

export const projectShareKey = (id: string) => 'project:' + id;
export const projectGroups = ['Review', 'Web', 'Print', 'Social', 'Editable originals'] as const;
export const projectShareInput = z.object({
  jobId: z.string().min(1).max(100),
  files: z.array(z.object({ id: z.string().min(1).max(100), group: z.enum(projectGroups) })).max(30),
  email: z.union([z.literal(''), z.string().email().max(160)]),
  note: z.string().max(1000),
  managed: z.boolean().optional(),
  documents: z.array(z.string().regex(/^[a-f0-9-]{72}$/)).max(10).default([]),
});
export const projectDecision = z.object({
  fileId: z.string().min(1).max(100),
  decision: z.enum(['approved', 'changes']),
  note: z.string().trim().max(1000),
});

export function projectFileAllowed(data: Workspace, id: string) {
  return !restrictedFileIds(data).has(id) &&
    !data.financialScans.some(scan => scan.fileId === id) &&
    !data.taxFilings.some(filing => filing.evidenceFileId === id);
}

export async function readProjectShare(token: string) {
  if (!/^[a-f0-9-]{72}$/.test(token)) return null;
  const db = getDb();
  const [link] = await db.select().from(invoiceShares).where(eq(invoiceShares.tokenHash, await tokenHash(token))).limit(1);
  if (!link || !link.invoiceId.startsWith('project:') || link.revoked || link.expiresAt <= new Date().toISOString()) return null;
  const config = projectShareInput.safeParse(JSON.parse(link.data));
  if (!config.success || projectShareKey(config.data.jobId) !== link.invoiceId) return null;
  const [account] = await db.select().from(hubAccounts).where(eq(hubAccounts.workspaceId, link.workspaceId)).limit(1);
  if (account?.state === 'suspended') return null;
  const [workspace] = await workspaceRepository.findById(link.workspaceId);
  if (!workspace) return null;
  const data = workspaceSchema.parse(JSON.parse(workspace.data));
  const job = data.jobs.find(item => item.id === config.data.jobId);
  if (!job) return null;
  const owned = await db.select().from(privateFiles).where(eq(privateFiles.workspaceId, link.workspaceId));
  const files = config.data.files.flatMap(entry => {
    const file = owned.find(item => item.id === entry.id);
    return file && projectFileAllowed(data, file.id) ? [{ ...file, group: entry.group }] : [];
  });
  return { link, config: config.data, workspace, data, job, files };
}

export function canReviewProject(config: { email: string }, user: { email: string; emailVerified?: boolean } | null) {
  return !!(config.email && user?.emailVerified === true && user.email.toLowerCase() === config.email.toLowerCase());
}

export function deliveredProjectFiles<T extends { id: string; group: string; category: string }>(files: T[], job: Workspace['jobs'][number]) {
  return files.flatMap(file => {
    if (file.group !== 'Review') return [file];
    if (!job.reviews?.some(review => review.fileId === file.id && review.decision === 'approved')) return [];
    return [{ ...file, group: ['Web', 'Print', 'Social', 'Editable originals'].includes(file.category) ? file.category : 'Approved' }];
  });
}
