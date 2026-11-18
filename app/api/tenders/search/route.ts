import {fetchAdvertisedTenders, searchIndex, type SearchIndex} from '../../../../lib/tender-search';
import {provinces} from '../../../../lib/tenders';
export const dynamic = 'force-dynamic';

// All visitors share one short-lived index of public notices. Keywords and business records never go to Treasury.
let cached:SearchIndex|undefined;
async function currentIndex() {
  if (cached && Date.now()-Date.parse(cached.checkedAt)<120000) return cached;
  const index = await fetchAdvertisedTenders();
  cached = index;
  return index;
}
export async function GET(request:Request) {
  const params = new URL(request.url).searchParams;
  const keywords = params.get('q') || '';
  const province = params.get('province') || 'All provinces';
  const offset = Number(params.get('offset') || 0);
  const headers = {'Cache-Control':'no-store'};
  if (keywords.length>600 || !provinces.includes(province) || !Number.isSafeInteger(offset) || offset<0 || offset>9000) {
    return Response.json({error:'Check the search criteria.'},{status:400,headers});
  }
  try {return Response.json(searchIndex(await currentIndex(),keywords,province,offset),{headers});}
  catch(error) {console.warn('Public Treasury search failed',error instanceof Error?error.message:'upstream error');return Response.json({error:'National Treasury live search is unavailable. The saved feed is unchanged.'},{status:503,headers});}
}
