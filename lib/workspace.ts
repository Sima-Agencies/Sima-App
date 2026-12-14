import {tenderPreferencesSchema,tenderApplicationSchema} from './tenders.ts';
import {crmDealSchema} from './crm.ts';
import {dependencyCycle} from './job-timeline.ts';
import {cashPlanningSchema} from './cash-planning.ts';
import {formatMoney} from './format.ts';
import {leadNotifierSchema} from './lead-notifier.ts';
import {operatingRecordSchema} from './business-records.ts';
import {productSchema,stockMovementSchema,marketQuestionSchema} from './commerce.ts';
import {bankTransactionSchema} from './reconciliation.ts';
import {financialScanSchema} from './financial-scans.ts';
import {taxProfileSchema,taxFilingSchema} from './tax-centre.ts';
import {posSaleSchema,signedDocumentSchema,mailBriefSchema,campaignSchema} from './business-management.ts';
import {businessDetailsSchema,automationSettingsSchema,taskSourceSchema} from './business-home.ts';
import {profileDraftSchema} from './profile-schema.ts';
import {complianceItemSchema,tenderSchema,signatureSchema} from './upgrade-schema.ts';
import { invoiceDetailsSchema,deliverySchema,salesLineAmounts } from './business-suite.ts';
import { z } from 'zod';
import {assetCategories} from './asset-categories.ts';
import {expandStoredWorkspace} from './workspace-storage.ts';
const text=(n=500)=>z.string().max(n);
const id=z.string().min(1).max(100);
const logo=z.union([z.literal('/assets/luleka-farming.png'),z.literal('/assets/sima-logo.png'),z.string().max(350000).regex(/^(|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/)]);
export const brandSchema=z.object({business:text(120),tagline:text(160),about:text(2000),industry:text(100),audience:text(300),tone:text(100),email:text(160),phone:text(50),website:text(300),primary:z.string().regex(/^#[0-9a-fA-F]{6}$/),accent:z.string().regex(/^#[0-9a-fA-F]{6}$/),font:z.enum(['sans','serif']),logo,
 // Printed on invoices and quotes; SARS requires the supplier's address and VAT number on a tax invoice.
 vatNumber:text(40).optional(),registrationNumber:text(80).optional(),address:text(350).optional()});
export const lineSchema=z.object({taxTreatment:z.enum(['inherit','zero','exempt']).optional(),groupId:text(100).optional(),discountPercent:z.number().min(0).max(100).optional(),unit:text(45).optional(),detail:text(1800).optional(),description:text(300),quantity:z.number().min(0.01).max(100000),rate:z.number().min(0).max(100000000)});
const contact=z.object({documentTerms:text(2000).optional(),documentNotes:text(2000).optional(),id,name:text(120),company:text(160),email:text(160),phone:text(60),vatNumber:text(40).optional(),address:text(350).optional()});
export const quoteSchema=z.object({sourceRef:text(100).optional(),details:invoiceDetailsSchema.optional(),validUntil:text(40).optional(),documentType:z.enum(['quotation','proforma']).optional(),sourceQuoteId:text(100).optional(),id,customerId:text(100),number:text(40),title:text(200),lines:z.array(lineSchema).min(1).max(50),notes:text(2000),status:z.enum(['draft','sent','accepted','declined']),createdAt:text(40),customerSnapshot:contact.optional(),brand:brandSchema});
const task=z.object({sourceRef:text(100).optional(),source:taskSourceSchema.optional(),id,title:text(240),done:z.boolean(),assignee:text(100).default(''),start:text(40).default(''),due:text(40).default(''),stage:z.enum(['todo','doing','review','done']).default('todo'),priority:z.enum(['low','medium','high','urgent']).default('medium'),parentTaskId:text(100).optional(),dependsOnTaskIds:z.array(id).max(20).optional(),timeEntries:z.array(z.object({id,date:text(40),memberId:text(100),hours:z.number().positive().max(24),note:text(500),billable:z.boolean()})).max(200).optional()});
const job=z.object({sourceRef:text(100).optional(),id,quoteId:text(100),customerId:text(100),serviceId:text(100).optional(),photoAssetId:text(100).optional(),start:text(40).optional(),startsAfter:text(100).optional(),title:text(200),status:z.enum(['planned','in_progress','completed']),tasks:z.array(task).max(50),createdAt:text(40),brief:text(2000).default(''),due:text(40).default(''),deliverables:z.array(z.object({id,title:text(160),url:text(500),approved:z.boolean()})).max(30).default([]),
 linkedTaskIds:z.array(id).max(50).optional(),
 scope:text(2000).optional(),owner:text(100).optional(),teamIds:z.array(id).max(30).optional(),checklist:z.array(z.object({id,title:text(200),done:z.boolean()})).max(50).optional(),documentIds:z.array(id).max(50).optional(),templateId:text(100).optional(),
 reviews:z.array(z.object({fileId:id,fileName:text(160).optional(),managed:z.boolean().optional(),decision:z.enum(['approved','changes']),at:text(40),by:text(160),note:text(1000)})).max(100).optional(),
 deposit:z.object({required:z.boolean(),percent:z.number().min(0).max(100),confirmedAt:text(40),confirmedBy:text(160),method:z.enum(['','payment','manual'])}).optional()});
const invoice=z.object({sourceRef:text(100).optional(),details:invoiceDetailsSchema.optional(),id,jobId:text(100),customerId:text(100),quoteId:text(100),number:text(40),title:text(200),lines:z.array(lineSchema).min(1).max(50),notes:text(2000),status:z.enum(['draft','sent','paid']),dueDate:text(40),paidAt:text(40).default(''),createdAt:text(40),customerSnapshot:contact.optional(),brand:brandSchema});
const design=z.object({id,headline:text(120),body:text(400),cta:text(100),format:z.enum(['social','flyer','card']),createdAt:text(40)});
export const jobTemplatesSchema=z.array(z.object({id,title:text(160),match:text(160),tasks:z.array(text(240)).min(1).max(15)})).max(40);
const service=z.object({id,name:text(100),url:text(500),provider:text(100),renewal:text(40),notes:text(500)});
const creation=z.object({id,kind:z.enum(['social','flyer','poster','card','profile','cv']),title:text(120),fields:z.record(text(6000)),brand:brandSchema.omit({logo:true}),logo:text(100).default('current'),createdAt:text(40)});
const workspaceObjectSchema=z.object({cashPlanning:cashPlanningSchema.optional(),salesItems:z.array(lineSchema).max(200).optional(),salesNotes:text(2000).optional(),jobTemplates:jobTemplatesSchema.optional(),graphicDesign:z.string().max(1200000).optional(),studioDesign:z.string().max(60000).optional(),tenderPreferences:tenderPreferencesSchema.default({}),tenderApplications:z.array(tenderApplicationSchema).max(100).default([]),taxProfile:taxProfileSchema.default({}),taxFilings:z.array(taxFilingSchema).max(120).default([]),posSales:z.array(posSaleSchema).max(500).default([]),signedDocuments:z.array(signedDocumentSchema).max(200).default([]),mailBriefs:z.array(mailBriefSchema).max(300).default([]),campaigns:z.array(campaignSchema).max(200).default([]),bankTransactions:z.array(bankTransactionSchema).max(2000).default([]),products:z.array(productSchema).max(500).default([]),stockMovements:z.array(stockMovementSchema).max(2000).default([]),marketQuestions:z.array(marketQuestionSchema).max(500).default([]),financialScans:z.array(financialScanSchema).max(500).default([]),peopleRecords:z.array(z.object({id:text(100),memberId:text(100),kind:text(100),note:text(2000),date:text(40),status:text(100),createdAt:text(40)})).max(500).optional(),crmDeals:z.array(crmDealSchema).max(500).optional(),leadNotifier:leadNotifierSchema.default({}),operatingRecords:z.array(operatingRecordSchema).max(1000).optional(),businessDetails:businessDetailsSchema.optional(),automationSettings:automationSettingsSchema.optional(),publicProfile:profileDraftSchema.default({}),compliance:z.array(complianceItemSchema).max(100).default([]),tenders:z.array(tenderSchema).max(100).default([]),signatures:z.array(signatureSchema).max(20).default([]),clientProjects:z.array(deliverySchema).max(100).default([]),invoiceTemplate:invoiceDetailsSchema.optional(),cloudLinks:z.array(z.object({id,name:text(150),url:z.string().url().max(1000).refine(v=>/^https?:\/\//.test(v)),provider:z.enum(['Google Drive','OneDrive','Other'])})).max(50).default([]),brand:brandSchema,contacts:z.array(contact).max(500),quotes:z.array(quoteSchema).max(500),jobs:z.array(job).max(500),invoices:z.array(invoice).max(500),designs:z.array(design).max(100),services:z.array(service).max(100),creations:z.array(creation).max(100).default([]),assets:z.array(z.object({id,name:text(120),category:z.enum(assetCategories).optional(),image:z.string().max(120000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)})).max(8).default([]),members:z.array(z.object({id,name:text(120),email:text(160),role:text(120)})).max(50).default([]),requests:z.array(z.object({id,topic:text(160),details:text(2000),createdAt:text(40)})).max(50).default([]),advisory:z.object({goal:text(120),done:z.array(text(100)).max(30)}).default({goal:'Win more customers',done:[]})});
// Stored rows may hold shared images as references; expand them before validation.
export const workspaceSchema=z.preprocess(expandStoredWorkspace,workspaceObjectSchema.refine(data=>!dependencyCycle(data.jobs),{path:['jobs'],message:'A job dependency cannot form a cycle.'}));
export type Brand=z.infer<typeof brandSchema>;
export type Line=z.infer<typeof lineSchema>;
export type Task=z.infer<typeof task>;
export type Workspace=z.infer<typeof workspaceSchema>;
export function emptyWorkspace():Workspace{return workspaceSchema.parse({brand:{business:'',tagline:'',about:'',industry:'',audience:'',tone:'Friendly and professional',email:'',phone:'',website:'',primary:'#644c82',accent:'#d2fa20',font:'sans',logo:''},contacts:[],quotes:[],jobs:[],invoices:[],designs:[],services:[]});}
export const total=(lines:Line[])=>lines.reduce((sum,line)=>sum+salesLineAmounts(line).netCents,0)/100;
export const money=formatMoney;



