import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin, readBoundedJson } from '../../../lib/request-security';

const lookup = z.object({ placeId: z.string().trim().regex(/^[a-zA-Z0-9_-]{6,255}$/) });
const place = z.object({
  displayName: z.object({ text: z.string().max(500) }),
  formattedAddress: z.string().max(800).optional(),
  googleMapsUri: z.string().url().refine(value => {
    const url = new URL(value);
    return url.protocol === 'https:' && ['maps.google.com', 'www.google.com', 'maps.app.goo.gl'].includes(url.hostname);
  }),
  rating: z.number().min(0).max(5).optional(),
  userRatingCount: z.number().int().nonnegative().optional(),
});

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !isSameOrigin(request)) return Response.json({ error: 'Sign in to check a listing.' }, { status: 403 });
  try {
    const access = await resolveWorkspace(request, user);
    if (access.demo || !['owner', 'editor'].includes(access.role)) return Response.json({ error: 'An editable business workspace is required.' }, { status: 403 });
    if (!env.GOOGLE_PLACES_API_KEY) return Response.json({ error: 'Google lookup is unavailable. You can still paste your public Google Maps or review link.' }, { status: 503 });
    const { placeId } = lookup.parse(await readBoundedJson(request, 1000));
    const response = await fetch('https://places.googleapis.com/v1/places/' + placeId, {
      headers: {
        'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY,
        'X-Goog-FieldMask': 'displayName,formattedAddress,googleMapsUri,rating,userRatingCount',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return Response.json({ error: 'Google did not return that listing. Check the Place ID or paste your Maps link.' }, { status: 422 });
    return Response.json(place.parse(await response.json()), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'The listing could not be confirmed. Check your Place ID or paste your Maps link.' }, { status: 400 });
  }
}
