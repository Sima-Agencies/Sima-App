import {z} from 'zod';
import type {Workspace} from './workspace';

export const connectionProviders=[
 {id:'cipc',name:'CIPC',purpose:'Company identity',description:'Prefill registered company details after approved API access. Official document retrieval is not currently offered here.',access:'CIPC API subscription and confirmed integration access',source:'https://developer.cipc.co.za/'},
 {id:'sars',name:'SARS',purpose:'Tax compliance',description:'Assisted, owner-authorised TCS verification. A registration number alone cannot retrieve tax information. No unattended SARS connection is available.',access:'Owner-authorised verification through the official SARS process',source:'https://www.sars.gov.za/individuals/manage-your-tax-compliance-status/how-to-verify-tax-compliance-status/'},
 {id:'yoco',name:'Yoco',purpose:'Payment activity',description:'Proposed read-only payment and payout import. Merchant authorisation and approved integration access are required.',access:'Yoco partner/OAuth application and merchant authorisation',source:'https://developer.yoco.com/api-reference/oauth-api'},
 {id:'bank',name:'Business banking',purpose:'Cash-flow records',description:'Start with one supported bank. Availability depends on the bank, an approved agreement and account-holder consent.',access:'Banking integration agreement and account-holder authorisation',source:'https://developer.investec.com/third-parties'},
 {id:'drive',name:'Google Drive / OneDrive',purpose:'Selected business files',description:'Proposed import of files you explicitly select. Existing cloud links remain links; they are not synchronised folders.',access:'Registered cloud application, approved permissions and owner selection',source:'https://developers.google.com/workspace/drive/api/guides/api-specific-auth'},
] as const;
export const providerId=z.enum(['cipc','sars','yoco','bank','drive']);
export const identitySchema=z.object({registrationNumber:z.string().trim().regex(/^\d{4}\/\d{6}\/\d{2}$/,'Use the format YYYY/NNNNNN/NN.'),legalName:z.string().trim().min(2).max(160)});
export const connectionAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('identity'),...identitySchema.shape,confirmed:z.literal(true)}),
 z.object({action:z.literal('request'),provider:providerId,confirmed:z.literal(true)}),
 z.object({action:z.literal('withdraw'),provider:providerId}),
]);
export function approvedHandover(data:Workspace){return data.clientProjects.flatMap(project=>project.proofs.filter(p=>p.status==='approved').map(proof=>({...proof,id:project.id+':'+proof.id,project:project.title})));}
export function setupGaps(data:Workspace){return [
 {label:'Business name',done:!!data.brand.business.trim()},
 {label:'Reusable brand logo',done:!!data.brand.logo},
 {label:'Business contact details',done:!!data.brand.email&&!!data.brand.phone},
 {label:'Company registration file attached',done:data.compliance.some(c=>/cipc|registration/i.test(c.title)&&!!c.fileId)},
 {label:'Approved Sima deliverable available',done:approvedHandover(data).length>0},
 ];}
