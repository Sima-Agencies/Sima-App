import {z} from 'zod';
import type {Workspace} from './workspace.ts';

const safeUrl=z.string().max(1500).refine(v=>!v||/^https:\/\//i.test(v));
export const tenderNoticeSchema=z.object({
 id:z.string().min(1).max(120),reference:z.string().max(200),title:z.string().max(500),description:z.string().max(6000),buyer:z.string().max(250),province:z.string().max(100),
 updatedAt:z.string().max(40).default(''),publishedAt:z.string().max(40),closesAt:z.string().max(40),status:z.enum(['open','closed','cancelled','awarded','unknown']),sourceUrl:safeUrl,
 documents:z.array(z.object({title:z.string().max(250),url:safeUrl})).max(20),eligibility:z.string().max(4000),submission:z.string().max(4000)
});
export type TenderNotice=z.infer<typeof tenderNoticeSchema>;
export const tenderPreferencesSchema=z.object({keywords:z.string().max(600).default(''),province:z.string().max(100).default('All provinces'),alertsEnabled:z.boolean().default(true),lastSeenAt:z.string().max(40).default('')});
export const tenderApplicationSchema=z.object({id:z.string().min(1).max(100),notice:tenderNoticeSchema,status:z.enum(['Shortlisted','Preparing','Ready for review','Submitted','Awarded','Unsuccessful','Withdrawn']).default('Shortlisted'),specification:z.string().max(18000).default(''),draft:z.string().max(16000).default(''),notes:z.string().max(4000).default(''),checks:z.array(z.string().max(160)).max(40).default([]),createdAt:z.string().max(40),submittedAt:z.string().max(40).default(''),submissionReference:z.string().max(300).default('')});
export type TenderApplication=z.infer<typeof tenderApplicationSchema>;
export const applicationChecks=['Read the full bid and all addenda','Confirm eligibility and compulsory briefing','Check submission method, address and exact deadline','Gather the required registration, tax and supplier records','Complete the prescribed declarations and forms','Prepare the technical response and evidence','Review pricing, VAT and delivery costs','Obtain signatures and complete final review'];
export const provinces=['All provinces','Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','North West','Northern Cape','Western Cape'];
export function defaultTenderKeywords(data:Workspace){
 const text=[data.brand.industry,data.businessDetails?.services,data.businessDetails?.products].filter(Boolean).join(', ');
 return text.slice(0,600);
}
const relatedTerms:Record<string,RegExp>={
 'web development':/web(?:site)? (?:design|development|redesign)|websites?/i, website:/websites?|web development|web design/i,
 'graphic design':/graphic design|visual identity|creative design/i, branding:/branding|brand (?:identity|strategy|management)|vehicle wraps/i,
 'digital marketing':/digital marketing|digital strateg|online marketing|marketing agenc/i,'social media':/social media|social platform/i,
 ict:/\bict\b|information (?:and communication |communication )?technology|information systems/i,
 'digital skills':/digital skills|digital literacy|ict training/i
};
export function matchTender(t:TenderNotice,keywords:string,province:string){
 const terms=keywords.toLowerCase().split(/[,;\n]/).map(s=>s.trim()).filter(s=>s.length>1).slice(0,25);
 const text=[t.reference,t.title,t.description,t.buyer].join(' ').toLowerCase();
 const matched=terms.filter(term=>relatedTerms[term]?.test(text)||new RegExp('(?:^|[^a-z0-9])'+term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z0-9])','i').test(text));
 const locationMatch=!province||province==='All provinces'||t.province===province||t.province==='National'||!t.province;
 return {matches:locationMatch&&(!terms.length||matched.length>0),matched,score:matched.length};
}
export function isOpenTender(t:TenderNotice,now=Date.now()){
 return t.status==='open'&&(!t.closesAt||Date.parse(t.closesAt)>now);
}
export function tenderDeadline(value:string){
 return value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',dateStyle:'medium',timeStyle:'short'})+' SAST':'Confirm deadline with issuer';
}
export function applicationOutline(data:Workspace,application:TenderApplication){
 const n=application.notice,b=data.businessDetails;
 const requirements=application.specification.split(/\n|(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>/must|required|mandatory|compulsory|deadline|closing|submit|evaluation|minimum|briefing/i.test(s)).slice(0,20).map(s=>'• '+s.slice(0,700)).join('\n');
 return `DRAFT FOR REVIEW\n${n.reference} — ${n.title}\nPrepared by ${data.brand.business||'[Business name]'}\n\n1. Understanding of the brief\n${n.description||'[Summarise the scope from the bid documents]'}\n\n2. Our business and relevant capability\n${data.brand.about||'[Add your business introduction]'}\n${b?.services||b?.capabilities||'[Describe relevant services and capabilities]'}\n\n3. Proposed approach\n[Break the required work into stages, deliverables and acceptance criteria.]\n\n4. Delivery plan and team\n[Confirm people, responsibilities, timeframes and availability.]\n\n5. Relevant experience\n${b?.references||'[Add verifiable references and comparable work.]'}\n\n6. Pricing\n[Complete the issuer’s pricing schedule, including VAT treatment, assumptions and delivery costs.]\n\n7. Supporting evidence\n[Use the bid’s checklist and prescribed forms. Confirm validity with the issuing authority.]\n\n8. Submission review\nDeadline: ${tenderDeadline(n.closesAt)}\n${n.submission||'[Confirm submission method and address in the original bid documents.]'}\n\nFlagged requirements from pasted text (review in context)\n${requirements||'[Paste the bid requirements to identify mandatory items.]'}\n\nOpen questions\n[Confirm eligibility, compulsory briefing, evaluation criteria, required evidence and any addenda.]`;
}
