import { and, eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { invoiceShares, privateFiles, workspaceAccess, hubAccounts } from '../../../db/schema';
import { getChatGPTUser } from '../../chatgpt-auth';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin, readBoundedJson } from '../../../lib/request-security';
import { projectFileAllowed, projectShareInput, projectShareKey } from '../../../lib/project-share';
import { parseSalesShareKey } from '../../../lib/sales-share';
import { tokenHash } from '../../../lib/share-token';
import { workspaceRepository } from '../../../lib/workspace/workspace-repository';
import { workspaceSchema } from '../../../lib/workspace';
import { isSimaAdmin, audit } from '../../../lib/admin';
import { shareableFiles } from '../../../lib/admin-files';

export const dynamic = 'force-dynamic';
async function mutate(request: Request, revoke: boolean) {
  const user = await getChatGPTUser();
  if (!user || !isSameOrigin(request)) return Response.json({ error: 'Sign in to manage project links.' }, { status: 403 });
  try {
    const query = new URL(request.url).searchParams;
    const admin = query.get('admin') === '1';
    if (admin && !isSimaAdmin(user)) return Response.json({ error: 'SIMA administrator access required.' }, { status: 403 });
    const access = admin ? { key: query.get('workspace') || '', demo: false, role: 'owner' } : await resolveWorkspace(request, user);
    if (admin && (!access.key || access.key.includes(':demo:'))) throw Error('Select a live client workspace.');
    if (access.demo || !['owner', 'editor'].includes(access.role)) return Response.json({ error: 'Project sharing requires an editable workspace.' }, { status: 403 });
    const config = { ...projectShareInput.parse(await readBoundedJson(request, 12000)), managed: admin };
    const db = getDb();
    const key = projectShareKey(config.jobId);
    const [account] = await db.select().from(hubAccounts).where(eq(hubAccounts.workspaceId, access.key)).limit(1);
    if (account?.state === 'suspended') throw Error('This workspace is suspended.');
    if (admin && query.get('invite') === '1' && !revoke) {
      const [grant] = await db.select().from(workspaceAccess).where(and(eq(workspaceAccess.workspaceId, access.key), eq(workspaceAccess.email, config.email.toLowerCase()), eq(workspaceAccess.role, 'owner'))).limit(1);
      if (!grant || !access.key.startsWith('client-')) throw Error('Use the designated owner email from the client intake.');
      const invite = crypto.randomUUID() + crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
      await db.insert(invoiceShares).values({ id: crypto.randomUUID(), workspaceId: access.key, invoiceId: 'claim:' + grant.id, tokenHash: await tokenHash(invite), expiresAt, data: '{}', revoked: 0 });
      await audit(user, 'client:activation-invite', access.key, 'Created a workspace activation link.');
      return Response.json({ url: new URL('/claim/' + invite, request.url).href, expiresAt }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (revoke) {
      await db.update(invoiceShares).set({ revoked: 1 }).where(and(eq(invoiceShares.workspaceId, access.key), eq(invoiceShares.invoiceId, key)));
      return Response.json({ ok: true });
    }
    const [row] = await workspaceRepository.findById(access.key);
    const data = row && workspaceSchema.parse(JSON.parse(row.data));
    if (!data || !row) throw Error('Workspace unavailable.');
    const files = admin ? await shareableFiles(access.key) : await db.select({ id: privateFiles.id }).from(privateFiles).where(eq(privateFiles.workspaceId, access.key));
    const ids = new Set(config.files.map(file => file.id));
    if (ids.size !== config.files.length || [...ids].some(id => !files.some(file => file.id === id) || !projectFileAllowed(data, id))) {
      throw Error('Select only shareable files from this workspace.');
    }
    if (!data.jobs.some(job => job.id === config.jobId)) {
      const project = admin && data.clientProjects.find(item => item.id === config.jobId);
      if (!project || data.jobs.length >= 500) throw Error('Job unavailable.');
      const at = new Date().toISOString();
      data.jobs.push({ id: project.id, quoteId: '', customerId: '', title: project.title, status: 'planned', createdAt: at, brief: '', due: project.due, deliverables: [], tasks: [{ id: crypto.randomUUID(), title: 'Customer review', stage: 'todo', done: false, priority: 'medium', assignee: '', due: '', start: '' }] });
      const [updated] = await workspaceRepository.save(access.key, row.revision, JSON.stringify(data), at);
      if (!updated) throw Error('The workspace changed. Reload and retry.');
    }
    const job = data.jobs.find(item => item.id === config.jobId)!;
    if (admin && config.documents.length) throw Error('Share documents from the business job card.');
    for (const documentToken of config.documents) {
      const [document] = await db.select().from(invoiceShares).where(and(eq(invoiceShares.workspaceId, access.key), eq(invoiceShares.tokenHash, await tokenHash(documentToken)), eq(invoiceShares.revoked, 0))).limit(1);
      if (!document || /^(project|claim):/.test(document.invoiceId) || document.expiresAt <= new Date().toISOString()) throw Error('One of these document links is unavailable.');
      const { id, kind } = parseSalesShareKey(document.invoiceId);
      const linked = job.documentIds?.includes(id) || (kind === 'quote' ? job.quoteId === id : data.invoices.some(invoice => invoice.id === id && invoice.jobId === job.id));
      if (!linked) throw Error('Share only documents linked to this job.');
    }
    const token = crypto.randomUUID() + crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
    const existing = await db.select().from(invoiceShares).where(and(eq(invoiceShares.workspaceId, access.key), eq(invoiceShares.invoiceId, key), eq(invoiceShares.revoked, 0)));
    // Preserve a recipient’s current URL when the team publishes a new set of files.
    for (const link of existing) {
      const saved = projectShareInput.safeParse(JSON.parse(link.data));
      if (saved.success && saved.data.email.toLowerCase() === config.email.toLowerCase() && link.expiresAt > new Date().toISOString()) {
        await db.update(invoiceShares).set({ data: JSON.stringify(config), expiresAt }).where(and(eq(invoiceShares.id, link.id), eq(invoiceShares.revoked, 0)));
      }
    }
    await db.insert(invoiceShares).values({
      id: crypto.randomUUID(), workspaceId: access.key, invoiceId: key,
      tokenHash: await tokenHash(token), expiresAt, data: JSON.stringify(config), revoked: 0,
    });
    if (admin) await audit(user, 'client:project-share', access.key, 'Shared selected client files.');
    return Response.json({ url: new URL('/project/' + token, request.url).href, expiresAt }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Unable to update the project link.' }, { status: 400 });
  }
}

export const POST = (request: Request) => mutate(request, false);
export const DELETE = (request: Request) => mutate(request, true);
