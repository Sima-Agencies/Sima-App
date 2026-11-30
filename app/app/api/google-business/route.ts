import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { reserveAIRequest } from '../../../lib/ai-quota';
import { getChatGPTUser } from '../../chatgpt-auth';
import { resolveWorkspace } from '../../../lib/workspace-access';
import { isSameOrigin, readBoundedJson } from '../../../lib/request-security';
import { googleLinkHint, googleListingSchema, googleListingUrl, googlePlaceId } from '../../../lib/google-business';

const lookup = z.object({
 placeId: googlePlaceId.optional(), link: z.string().trim().max(1000).optional(),
 name: z.string().trim().max(120).optional(), location: z.string().trim().max(200).optional(),
}).refine(input => Boolean(input.link || input.placeId));
const fields = ['id','displayName','formattedAddress','googleMapsUri','attributions'];
const noStore = { 'Cache-Control': 'no-store' };

async function linkHint(link: string, signal: AbortSignal) {
 let url = googleListingUrl(link);
 for (let i = 0; i < 4 && ['g.page','maps.app.goo.gl','share.google'].includes(url.hostname); i++) {
  const response = await fetch(url, { redirect: 'manual', signal });
  const next = response.headers.get('location');
  await response.body?.cancel();
  if (response.status < 300 || response.status >= 400 || !next) break;
  url = googleListingUrl(new URL(next,url).href);
 }
 return googleLinkHint(url);
}

export async function POST(request: Request) {
 const user = await getChatGPTUser();
 if (!user || !isSameOrigin(request)) return Response.json({ error: 'Sign in to check a Google listing.' }, { status: 403 });
 try {
  const access = await resolveWorkspace(request,user);
  if (access.demo || !['owner','editor'].includes(access.role)) return Response.json({ error: 'An editable business workspace is required.' }, { status: 403 });
  const input = lookup.parse(await readBoundedJson(request,3000));
  if (input.link) googleListingUrl(input.link);
  const key = env.GOOGLE_PLACES_API_KEY;
  if (!key) return Response.json({ error: 'Live Google reviews are awaiting a Places API connection. You can still save your Google link.' }, { status: 503, headers: noStore });
  if(!env.DB)return Response.json({error:'Google lookup is temporarily unavailable.'},{status:503,headers:noStore});
  if(!await reserveAIRequest(env.DB,'google-business:'+user.userId))return Response.json({error:'Too many Google lookups. Try again in a minute.'},{status:429,headers:{...noStore,'Retry-After':'60'}});
  const signal = AbortSignal.timeout(8500);
  const hint = input.placeId ? {placeId: input.placeId,query:''} : await linkHint(input.link!,signal).catch(() => ({placeId:undefined,query:''}));
  if (hint.placeId) {
   const response = await fetch('https://places.googleapis.com/v1/places/'+hint.placeId,{
    headers: { 'X-Goog-Api-Key':key,'X-Goog-FieldMask':[...fields,'rating','userRatingCount','reviews'].join(',') },
    redirect:'error',signal,
   });
   if (!response.ok) return googleError(response.status);
   return Response.json({ listing:googleListingSchema.parse(await response.json()) }, { headers:noStore });
  }
  const query = [hint.query || input.name,input.location].filter(Boolean).join(', ').slice(0,300);
  if (!query) return Response.json({error:'Add the business name and town, or paste a full Google Maps listing link.'},{status:422,headers:noStore});
  const response = await fetch('https://places.googleapis.com/v1/places:searchText',{
   method:'POST',
   headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':fields.map(field=>'places.'+field).join(','),'Content-Type':'application/json'},
   body:JSON.stringify({textQuery:query,pageSize:4,regionCode:'ZA'}),redirect:'error',signal,
  });
  if (!response.ok) return googleError(response.status);
  const {places=[]} = z.object({places:z.array(googleListingSchema).optional()}).parse(await response.json());
  return Response.json({candidates:places},{headers:noStore});
 } catch (error) {
  return Response.json({error:error instanceof z.ZodError?'Check the Google link or Place ID.':'The Google listing could not be checked. Try again or open the saved link.'},{status:400,headers:noStore});
 }
}

function googleError(status:number){
 return Response.json({error:status===404?'Google could not find that listing. Check the link or search by business name and town.':'Google could not return the listing. Check the Places connection or use your saved Google link.'},{status:status===404?422:502,headers:noStore});
}
