import { z } from 'zod';

export const googlePlaceId = z.string().trim().regex(/^[a-zA-Z0-9_-]{6,255}$/);
const googleHosts = new Set(['g.page','maps.app.goo.gl','share.google','google.com','www.google.com','maps.google.com','search.google.com','business.google.com','maps.google.co.za','www.google.co.za']);
const externalHttps = z.string().max(2000).url().refine(value => {
 const url = new URL(value);
 return url.protocol === 'https:' && !url.username && !url.password && !url.port;
});
export function googleListingUrl(value: string): URL {
 const url = new URL(value);
 if (url.protocol !== 'https:' || url.username || url.password || url.port || !googleHosts.has(url.hostname)) {
  throw Error('Paste a public Google Business Profile or Maps link.');
 }
 return url;
}

export function googleLinkHint(url: URL) {
 const parameter = ['query_place_id', 'place_id', 'placeid', 'ftid'].map(key => url.searchParams.get(key)).find(id => id && googlePlaceId.safeParse(id).success);
 const place = url.pathname.split('/place/')[1]?.split('/')[0].replaceAll('+', ' ');
 const pathId = url.href.match(/!1s(ChI[A-Za-z0-9_-]{8,255})(?:[!/?&#]|$)/)?.[1];
 return { placeId: parameter || pathId, query: (place ? decodeURIComponent(place) : url.searchParams.get('query') || url.searchParams.get('q') || '').slice(0, 220) };
}
const languageString = z.object({ text: z.string().max(16000), languageCode: z.string().optional() });
const attribution = z.object({ displayName: z.string().max(500), uri: externalHttps.optional(), photoUri: externalHttps.optional() });
export const googleListingSchema = z.object({
 id: googlePlaceId,
 displayName: languageString,
 formattedAddress: z.string().max(800).optional(),
 googleMapsUri: z.string().max(1500).refine(value => { try { googleListingUrl(value); return true; } catch { return false; } }),
 rating: z.number().min(0).max(5).optional(),
 userRatingCount: z.number().int().nonnegative().optional(),
 attributions: z.array(z.object({ provider: z.string(), providerUri: externalHttps.optional() })).optional(),
 reviews: z.array(z.object({
  name: z.string(),
  rating: z.number().min(1).max(5),
  text: languageString.optional(),
  originalText: languageString.optional(),
  relativePublishTimeDescription: z.string().optional(),
  googleMapsUri: externalHttps.optional(),
  authorAttribution: attribution,
 })).max(5).optional(),
});
export type GoogleListing = z.infer<typeof googleListingSchema>;
