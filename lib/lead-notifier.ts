import {z} from 'zod';
import {prospectCities,prospectTypes} from './prospect-categories.ts';
export const prospectSchema=z.object({id:z.string().max(80),name:z.string().max(250),phone:z.string().max(250).default(''),email:z.string().max(250).default(''),website:z.string().max(500).default(''),address:z.string().max(250).default(''),mapUrl:z.string().url().max(500),socials:z.array(z.object({label:z.string().max(30),url:z.string().url().max(500)})).max(3).default([]),foundAt:z.string().max(40).default(''),postedAt:z.string().max(40).default(''),lastCheckedAt:z.string().max(40).default(''),source:z.enum(['public-request','web-request','directory']).default('directory'),evidence:z.string().max(500).default(''),closesAt:z.string().max(40).default(''),fitScore:z.number().int().min(0).max(100).default(0)});
export type Prospect=z.infer<typeof prospectSchema>;
export const leadNotifierSchema=z.object({enabled:z.boolean().default(false),city:z.enum(Object.keys(prospectCities) as [keyof typeof prospectCities,...(keyof typeof prospectCities)[]]).default('Johannesburg'),type:z.enum(Object.keys(prospectTypes) as [keyof typeof prospectTypes,...(keyof typeof prospectTypes)[]]).default('shops'),keyword:z.string().trim().max(100).default(''),intentOnly:z.boolean().default(true),radiusKm:z.number().int().min(10).max(500).default(50),customerType:z.enum(['any','business','individual']).default('any'),excludedIndustries:z.string().trim().max(200).default(''),lastCheck:z.string().max(40).default(''),lastAttempt:z.string().max(40).default(''),lastError:z.string().max(250).default(''),seenIds:z.array(z.string().max(80)).max(400).default([]),unreadIds:z.array(z.string().max(80)).max(60).default([]),matches:z.array(prospectSchema).max(60).default([])});
export type LeadNotifier=z.infer<typeof leadNotifierSchema>;
export function leadCheckDue(settings:LeadNotifier,now=Date.now()){const last=Date.parse(settings.lastAttempt||settings.lastCheck);return settings.enabled&&(!Number.isFinite(last)||now-last>=86400000)}
export function visibleLeadUnreadCount(settings:LeadNotifier, intentOnly=settings.intentOnly){
 const kind=intentOnly?'web-request':'directory';
 const matching=new Set(settings.matches.filter(item=>item.source===kind).map(item=>item.id));
 return settings.unreadIds.filter(id=>matching.has(id)).length;
}
export function mergeLeadMatches(settings:LeadNotifier,prospects:Prospect[],checkedAt=new Date().toISOString()){
 const seen=new Set(settings.seenIds),unread=new Set(settings.unreadIds);
 const fresh=prospects.filter(item=>!seen.has(item.id)).map(item=>({...item,foundAt:checkedAt,lastCheckedAt:checkedAt}));
 for(const item of prospects)seen.add(item.id);
 for(const item of fresh)unread.add(item.id);
 const latest=new Map(prospects.map(item=>[item.id,{...item,lastCheckedAt:checkedAt}]));
 const matches=[...fresh,...settings.matches.filter(item=>item.source!=='public-request'&&!fresh.some(next=>next.id===item.id)).map(item=>({...item,...latest.get(item.id),foundAt:item.foundAt}))].slice(0,60);
 const kept=new Set(matches.map(item=>item.id));
 return {...settings,lastCheck:checkedAt,lastAttempt:checkedAt,lastError:'',seenIds:[...seen].slice(-400),unreadIds:[...unread].filter(id=>kept.has(id)),matches,newCount:fresh.length};
}
