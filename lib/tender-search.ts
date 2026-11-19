import {isOpenTender, matchTender, type TenderNotice} from './tenders.ts';

export type SearchIndex = {checkedAt:string; notices:TenderNotice[]; partial:boolean};
export type TenderSearchResult = {checkedAt:string; notices:TenderNotice[]; partial:boolean; total:number;sources?:{id:string;label:string;url:string;state:string;checkedAt:string;partial:boolean}[];alternatives?:TenderNotice[]};
const portal = 'https://www.etenders.gov.za';
const pageSize = 3000;
const clean = (value:unknown, max:number) => typeof value === 'string'
  ? value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

function portalDate(value:unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return '';
  const zoned = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : value + '+02:00';
  const time = Date.parse(zoned);
  return Number.isFinite(time) ? new Date(time).toISOString() : '';
}

function documentRank(title:string){
  if(/invitation to (?:tender|bid|quote)|request for (?:quotation|proposal)|scope of work|terms of reference|\b(?:rfq|rfp|rft)\b/i.test(title))return 2;
  return /affidavit|sbd|annexure|tax clearance/i.test(title)?0:1;
}
function documents(raw:unknown):TenderNotice['documents'] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(d => {
    if (!d || d.active === false || !/^[a-f\d-]{36}$/i.test(d.supportDocumentID) || !/^\.[a-z\d]{1,8}$/i.test(d.extension)) return [];
    const title = clean(d.fileName, 250);
    if (!title) return [];
    const link = new URL('/home/Download/', portal);
    link.search = new URLSearchParams({blobName:d.supportDocumentID + d.extension, downloadedFileName:String(d.fileName)}).toString();
    return link.href.length <= 1500 ? [{title, url:link.href}] : [];
    }).sort((a,b)=>documentRank(b.title)-documentRank(a.title)).slice(0,20);
}

export function portalNotice(raw:unknown, now:number):TenderNotice|null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string,unknown>;
  const closesAt = portalDate(row.closing_Date);
  const reference = clean(row.tender_No, 200);
  if (row.status !== 'Published' || Date.parse(portalDate(row.date_Published))>now || !Number.isSafeInteger(row.id) || !reference || !closesAt || Date.parse(closesAt) <= now) return null;
  const description = clean(row.description, 6000);
  const briefingDate = portalDate(row.compulsory_briefing_session);
  const briefing = row.briefingSession === true ? [
    row.briefingCompulsory === true ? 'Compulsory briefing.' : 'Briefing listed.',
    briefingDate && 'Date: ' + new Date(briefingDate).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'}) + ' SAST.',
    clean(row.briefingVenue, 300)
  ].filter(Boolean).join(' ') : '';
  return {
    id:'etender-' + row.id, reference, title:description.slice(0,500) || reference, description,
    buyer:clean(row.organ_of_State || row.department,250), province:clean(row.province,100),
    closesAt, publishedAt:portalDate(row.date_Published), updatedAt:'', status:'open',
    sourceUrl:portal + '/Home/TenderDetails?id=' + row.id, documents:documents(row.supportDocument),
    eligibility:[clean(row.conditions,3400), briefing].filter(text => text && text !== 'N/A').join('\n'),
    submission:row.eSubmission === true ? 'The official listing offers eSubmission. Check the bid documents for instructions.' : '',
  };
}

export function searchIndex(index:SearchIndex, keywords:string, province:string, offset=0, now=Date.now()):TenderSearchResult {
  const results = index.notices.filter(n => isOpenTender(n,now)).map(notice => ({notice,match:matchTender(notice,keywords,province)}))
    .filter(item => item.match.matches)
    .sort((a,b) => b.match.score-a.match.score || Number(/^(?:Gauteng|National)$/i.test(b.notice.province))-Number(/^(?:Gauteng|National)$/i.test(a.notice.province)) || Number(b.notice.id.startsWith('etender-'))-Number(a.notice.id.startsWith('etender-')) || a.notice.closesAt.localeCompare(b.notice.closesAt) || a.notice.id.localeCompare(b.notice.id));
  return {notices:results.slice(offset,offset+50).map(r=>r.notice),total:results.length,checkedAt:index.checkedAt,partial:index.partial};
}

export async function fetchAdvertisedTenders(fetcher:typeof fetch=fetch, now=Date.now()):Promise<SearchIndex> {
  const notices = new Map<string,TenderNotice>();
  const signal = AbortSignal.timeout(25000);
  for (let start=0; start<pageSize*3; start+=pageSize) {
    const url = new URL('/Home/PaginatedTenderOpportunities',portal);
    url.search = new URLSearchParams({status:'1',draw:'1',start:String(start),length:String(pageSize)}).toString();
    const response = await fetcher(url,{headers:{Accept:'application/json'},signal});
    if (!response.ok) throw Error('Treasury returned HTTP '+response.status);
    const body = await response.json() as {data?:unknown[];recordsTotal?:number};
    if (!Array.isArray(body.data) || typeof body.recordsTotal !== 'number' || !Number.isSafeInteger(body.recordsTotal) || body.recordsTotal < 0) throw Error('Unexpected Treasury response.');
    for (const row of body.data) {
      const notice = portalNotice(row, now);
      if (notice) notices.set(notice.id, notice);
    }
    if (start+body.data.length >= body.recordsTotal) return {checkedAt:new Date(now).toISOString(),notices:[...notices.values()],partial:false};
    if (body.data.length !== pageSize) break;
  }
  return {checkedAt:new Date(now).toISOString(),notices:[...notices.values()],partial:true};
}
