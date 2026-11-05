import {z} from 'zod';
export const businessDetailsSchema=z.object({
 registeredName:z.string().max(160).default(''),tradingName:z.string().max(160).default(''),
 registrationNumber:z.string().max(80).default(''),businessType:z.string().max(100).default(''),
 history:z.string().max(4000).default(''),mission:z.string().max(2000).default(''),vision:z.string().max(2000).default(''),values:z.string().max(2000).default(''),
 physicalAddress:z.string().max(1000).default(''),postalAddress:z.string().max(1000).default(''),
 directors:z.string().max(2000).default(''),ownership:z.string().max(2000).default(''),bbbee:z.string().max(1000).default(''),
 products:z.string().max(3000).default(''),services:z.string().max(3000).default(''),capabilities:z.string().max(3000).default(''),references:z.string().max(2000).default(''),
 banking:z.string().max(1500).default(''),tax:z.string().max(1500).default(''),certifications:z.string().max(2000).default(''),funding:z.string().max(2000).default(''),
 stage:z.enum(['Start','Set up','Operate','Grow','Scale']).default('Start'),onboardingDeferred:z.boolean().default(false)
});
export type BusinessDetails=z.infer<typeof businessDetailsSchema>;
export const emptyBusinessDetails=()=>businessDetailsSchema.parse({});
export const automationSettingsSchema=z.object({
 enabled:z.array(z.enum(['quote-follow-up','invoice-overdue','compliance-renewal','domain-renewal'])).max(4).default([]),
 history:z.array(z.object({id:z.string().max(150),at:z.string().max(40),message:z.string().max(300),sourceId:z.string().max(100)})).max(500).default([])
});
export const taskSourceSchema=z.object({category:z.enum(['quote','invoice','compliance','domain','record','crm']),id:z.string().max(100),view:z.enum(['finance','compliance','website','operations','growth','crm']),rule:z.string().max(100)});
export const primaryNavigation=[
 ['home','Overview','Your business command centre.'],
 ['tasks','My Tasks','Your connected next actions.'],
 ['growth','Connect','Funders, incubators, partnerships and marketplaces.'],
 ['create','Create','Your daily business and design tools.'],
 ['assets','Files & Assets','Business documents, uploads and deliverables.'],
 ['compliance','Compliance','Documents, readiness and renewal planning.'],
 ['crm','CRM','Contacts, leads, deals and follow-ups.'],
 ['profile','Business Profile','Your business information and public introduction.'],
 ['finance','Finance','Quotations, invoices, receipts and records.'],
 ['brand','Brand & Design','Your brand kit and creative outputs.'],
 ['website','Web & Domain','Websites, hosting, domains and business email.'],
 ['operations','Operations','Projects, people and daily work.'],
 ['performance','Analysis & Performance','Recorded activity and business results.'],
 ['desk','SIMA Desk','Your projects, requests and conversations with SIMA.']
] as const;
export type PrimaryView=typeof primaryNavigation[number][0];
