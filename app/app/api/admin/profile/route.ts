import { z } from 'zod';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { isSimaAdmin, audit } from '../../../../lib/admin';
import { adminWorkspace } from '../../../../lib/admin-files';
import { profileDraftSchema } from '../../../../lib/profile-schema';
import { isSameOrigin, readBoundedJson } from '../../../../lib/request-security';
import { workspaceRepository } from '../../../../lib/workspace/workspace-repository';
import { workspaceSchema } from '../../../../lib/workspace';

const input = z.object({
  workspace: z.string().min(1).max(200), revision: z.number().int().positive(),
  reason: z.string().trim().min(5).max(500),
  profile: profileDraftSchema.pick({
    name: true, tagline: true, bio: true, industry: true, location: true, website: true, phone: true, googleProfileUrl: true, googleReviewUrl: true, social: true,
  }).extend({ name: z.string().trim().min(1).max(120), tagline: z.string().max(160), bio: z.string().max(2000), industry: z.string().max(100), website: z.string().max(300), phone: z.string().max(50) }),
});
export async function PUT(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !isSimaAdmin(user) || !isSameOrigin(request)) return Response.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = input.parse(await readBoundedJson(request, 16000));
    if (body.workspace.includes(':demo:')) return Response.json({ error: 'Demo records are read-only.' }, { status: 400 });
    const { row, data } = await adminWorkspace(body.workspace);
    if (row.revision !== body.revision) return Response.json({ error: 'The business profile changed. Reload it before saving.' }, { status: 409 });
    const profile = body.profile;
    const next = workspaceSchema.parse({
      ...data,
      brand: { ...data.brand, business: profile.name, tagline: profile.tagline, about: profile.bio, industry: profile.industry, phone: profile.phone, website: profile.website },
      publicProfile: { ...data.publicProfile, ...profile },
    });
    const [updated] = await workspaceRepository.save(body.workspace, row.revision, JSON.stringify(next), new Date().toISOString());
    if (!updated) return Response.json({ error: 'The workspace changed. Reload and try again.' }, { status: 409 });
    await audit(user, 'client-profile:update', body.workspace, body.reason);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Check the profile fields. Use complete HTTPS links for Google and valid website and social links.' }, { status: 400 });
  }
}
