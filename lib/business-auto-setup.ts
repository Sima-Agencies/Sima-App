import type {Workspace} from './workspace.ts';
import type {PublicProfile} from './profile-schema.ts';
import type {WebsiteCatalogueSuggestion} from './website-profile.ts';
import {catalogueFromApprovedWebsite,catalogueFromApprovedDocument,catalogueFromProfile} from './catalogue-from-profile.ts';
import {generateBrandStarter} from './brand-starter.ts';

export type ApprovedSetup={websiteItems?:WebsiteCatalogueSuggestion[];websiteSource?:string;documentItems?:WebsiteCatalogueSuggestion[];documentSource?:{fileId:string;name:string};makeStarter?:boolean};

/** Owner-approved facts enter the private workspace together; existing offerings and drafts win. */
export function applyApprovedBusinessSetup(data:Workspace,profile:PublicProfile,approval:ApprovedSetup,uid:()=>string=()=>crypto.randomUUID(),at=new Date().toISOString()):Workspace{
 let next:Workspace={...data,brand:{...data.brand,business:profile.name,tagline:profile.tagline,about:profile.bio,email:profile.email,phone:profile.phone,website:profile.website,primary:profile.primary,accent:profile.accent,logo:profile.logo||data.brand.logo},publicProfile:{...data.publicProfile,...profile}};
 if(approval.websiteItems?.length&&approval.websiteSource)next=catalogueFromApprovedWebsite(next,approval.websiteItems,approval.websiteSource,uid,at);
 if(approval.documentItems?.length&&approval.documentSource)next=catalogueFromApprovedDocument(next,approval.documentItems,approval.documentSource.fileId,approval.documentSource.name,uid,at);
 next=catalogueFromProfile(next,profile,uid,at);
 if(approval.makeStarter&&next.creations.length<=95&&!next.creations.some(item=>item.id.startsWith('brand-starter-')))next=generateBrandStarter(next,at);
 return next;
}
