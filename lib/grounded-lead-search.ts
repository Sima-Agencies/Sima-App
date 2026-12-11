import {env} from 'cloudflare:workers';
import {parseGroundedBuyerRequests,type Interaction} from './grounded-lead-parser';
import {verifyBuyerRequestSource} from './grounded-lead-verifier';

export async function searchGroundedBuyerRequests(keyword:string,city:string,filters:{radiusKm:number;customerType:'any'|'business'|'individual';excludedIndustries:string},now=new Date()){
 if(!env.GEMINI_API_KEY)throw Error('AI web search is not connected.');
 const model=env.GEMINI_MODEL||'gemini-4-hydrogen';
 if(!/^gemini-[a-z0-9.-]+$/.test(model))throw Error('AI web search is not configured.');
 const excluded=filters.excludedIndustries.split(',').map(value=>value.trim()).filter(Boolean).slice(0,8).join(', ');
 const input=`Today is ${now.toISOString().slice(0,10)}. Find recent public posts from ${filters.customerType==='any'?'actual businesses or people':filters.customerType==='business'?'actual businesses':'actual individuals'} in or near ${city}, South Africa, within roughly ${filters.radiusKm} km, explicitly requesting ${keyword} from an external service provider. Search the web. ${excluded?'Exclude these industries: '+excluded+'. ':''}Exclude government tenders, RFPs, directories, seller advertising, employment vacancies and generic advice. Only include requests posted within the last 45 days with an original public page you can cite. Output at most 15 rows, one per line, exactly: Buyer | What they explicitly request | YYYY-MM-DD posting date | City or area. Attach a Google Search citation to every row. If none are verifiable, output NONE. Do not make up requests, dates, buyers or contact details.`;
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':env.GEMINI_API_KEY,'Content-Type':'application/json','Api-Revision':'2026-05-20'},body:JSON.stringify({model,input,tools:[{type:'google_search'}]}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Buyer-request search is unavailable right now.');
 const result=await response.json() as Interaction;
 const cited=parseGroundedBuyerRequests(result,keyword,now);
 const checked=await Promise.all(cited.slice(0,10).map(item=>verifyBuyerRequestSource(item)));
 return checked.filter(item=>item!==null);
}
