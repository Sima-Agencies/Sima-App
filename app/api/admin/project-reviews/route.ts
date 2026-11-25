import { z } from 'zod';
import { isSameOrigin, readBoundedJson } from '../../../../lib/request-security';
import { workspaceRepository } from '../../../../lib/workspace/workspace-repository';
import { workspaceSchema } from '../../../../lib/workspace';
import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { isSimaAdmin } from '../../../../lib/admin';

export const dynamic = 'force-dynamic';
export async function GET() {
  const user = await getChatGPTUser();
  if (!user || !isSimaAdmin(user)) return Response.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const result = await env.DB!.prepare(`
      SELECT w.user_id AS workspace, json_extract(w.data, '$.brand.business') AS business,
        json_extract(job.value, '$.id') AS jobId, json_extract(job.value, '$.title') AS job, json_extract(review.value, '$.fileId') AS fileId,
        json_extract(review.value, '$.fileName') AS fileName, json_extract(review.value, '$.note') AS note,
        json_extract(review.value, '$.at') AS at
      FROM sima_workspaces AS w, json_each(w.data, '$.jobs') AS job, json_each(job.value, '$.reviews') AS review
      WHERE json_extract(review.value, '$.decision') = 'changes'
        AND (json_extract(review.value, '$.managed') = 1 OR EXISTS (
          SELECT 1 FROM json_each(w.data, '$.clientProjects') AS project
          WHERE json_extract(project.value, '$.id') = json_extract(job.value, '$.id')
        ))
        AND EXISTS (
          SELECT 1 FROM json_each(job.value, '$.tasks') AS task
          WHERE json_extract(task.value, '$.id') = 'project-revision-' || json_extract(review.value, '$.fileId')
            AND json_extract(task.value, '$.done') = 0
        )
      ORDER BY at DESC LIMIT 50`).all();
    return Response.json({ reviews: result.results }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Unable to load revision requests.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !isSimaAdmin(user) || !isSameOrigin(request)) return Response.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const id = z.string().min(1).max(200);
    const body = z.object({ workspace: id, jobId: id, fileId: id }).parse(await readBoundedJson(request, 2000));
    const [row] = await workspaceRepository.findById(body.workspace);
    if (!row) return Response.json({ error: 'Business unavailable.' }, { status: 404 });
    const data = workspaceSchema.parse(JSON.parse(row.data));
    const job = data.jobs.find(item => item.id === body.jobId);
    const review = job?.reviews?.find(item => item.fileId === body.fileId && item.decision === 'changes');
    const task = job?.tasks.find(item => item.id === 'project-revision-' + body.fileId);
    if (!review || !task || !(review.managed || data.clientProjects.some(project => project.id === body.jobId))) {
      return Response.json({ error: 'Revision unavailable.' }, { status: 404 });
    }
    if (task.done) return Response.json({ ok: true });
    task.done = true;
    task.stage = 'done';
    const [saved] = await workspaceRepository.save(body.workspace, row.revision, JSON.stringify(data), new Date().toISOString());
    return saved ? Response.json({ ok: true }) : Response.json({ error: 'The workspace changed. Try again.' }, { status: 409 });
  } catch {
    return Response.json({ error: 'Unable to update revision.' }, { status: 400 });
  }
}
