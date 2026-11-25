import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { canReviewProject, deliveredProjectFiles, projectDecision, readProjectShare } from '../../../../lib/project-share';
import { isSameOrigin, readBoundedJson } from '../../../../lib/request-security';
import { workspaceRepository } from '../../../../lib/workspace/workspace-repository';
import { makeZip } from '../../../../lib/zip';
import { workspaceSchema } from '../../../../lib/workspace';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ token: string }> };
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" };
const fileName = (name: string) => name.replace(/[^a-zA-Z0-9 ._-]/g, '_').replace(/^\.+/, '') || 'file';

export async function GET(request: Request, { params }: Context) {
  const share = await readProjectShare((await params).token);
  if (!share || !env.BUCKET) return new Response('File unavailable.', { status: 404, headers });
  const query = new URL(request.url).searchParams;
  if (query.get('kit') === '1') {
    const final = deliveredProjectFiles(share.files, share.job);
    if (!final.length || final.reduce((sum, file) => sum + file.size, 0) > 20000000) {
      return new Response('Download the available files individually.', { status: 422, headers });
    }
    const entries = [];
    for (const [index, file] of final.entries()) {
      const object = await env.BUCKET.get('vault/' + file.id);
      if (!object) return new Response('One of the files is unavailable.', { status: 404, headers });
      entries.push({ name: file.group + '/' + (index + 1) + '-' + fileName(file.name), data: new Uint8Array(await object.arrayBuffer()) });
    }
    return new Response(makeZip(entries), { headers: { ...headers, 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="final-brand-kit.zip"' } });
  }
  const file = share.files.find(entry => entry.id === query.get('file'));
  if (!file) return new Response('File unavailable.', { status: 404, headers });
  const object = await env.BUCKET.get('vault/' + file.id);
  if (!object) return new Response('File unavailable.', { status: 404, headers });
  const inline = query.get('preview') === '1' && ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(file.mime);
  return new Response(object.body, { headers: { ...headers, 'Content-Type': file.mime, 'Content-Disposition': (inline ? 'inline' : 'attachment') + '; filename="' + fileName(file.name) + '"' } });
}

export async function POST(request: Request, { params }: Context) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Invalid origin.' }, { status: 403 });
  const { token } = await params;
  const user = await getChatGPTUser();
  try {
    const decision = projectDecision.parse(await readBoundedJson(request, 5000));
    if (decision.decision === 'changes' && !decision.note) return Response.json({ error: 'Describe the changes needed.' }, { status: 400 });
    for (let attempt = 0; attempt < 3; attempt++) {
      const share = await readProjectShare(token);
      if (!share || !user || !canReviewProject(share.config, user)) return Response.json({ error: 'Sign in with the invited, verified email to review.' }, { status: 403 });
      const file = share.files.find(entry => entry.id === decision.fileId && entry.group === 'Review');
      if (!file) return Response.json({ error: 'This version is unavailable for review.' }, { status: 404 });
      if (share.job.reviews?.some(review => review.fileId === file.id)) return Response.json({ ok: true });
      const at = new Date().toISOString();
      const review = { ...decision, fileName: file.name, managed: share.config.managed === true || share.data.clientProjects.some(project => project.id === share.job.id), at, by: user.email.slice(0, 160) };
      const versionTaskId = 'project-revision-' + file.id;
      if (decision.decision === 'changes') {
        if (share.job.tasks.length >= 50) return Response.json({ error: 'The project team needs to make space for another task.' }, { status: 409 });
        share.job.tasks.push({ id: versionTaskId, title: ('Revise ' + file.name).slice(0, 240), done: false, stage: 'todo', priority: 'high', assignee: '', start: '', due: '' });
      } else if (share.files.filter(entry => entry.group === 'Review').every(entry => entry.id === file.id || share.job.reviews?.some(item => item.fileId === entry.id && item.decision === 'approved'))) {
        const task = share.job.tasks.find(item => item.title === 'Customer review');
        if (task) { task.done = true; task.stage = 'done'; }
      }
      share.job.reviews = [...(share.job.reviews || []), review];
      const parsed = workspaceSchema.parse(share.data);
      const [saved] = await workspaceRepository.save(share.link.workspaceId, share.workspace.revision, JSON.stringify(parsed), at);
      if (saved) return Response.json({ ok: true });
    }
    return Response.json({ error: 'The project changed. Reload and try again.' }, { status: 409 });
  } catch {
    return Response.json({ error: 'Unable to record the review.' }, { status: 400 });
  }
}
