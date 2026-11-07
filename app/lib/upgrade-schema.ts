import { z } from 'zod';
export const complianceItemSchema=z.object({id:z.string().max(100),title:z.string().min(1).max(160),category:z.enum(['CIPC','Tax compliance','CSD','B-BBEE','Banking','Other']),fileId:z.string().max(100).default(''),reviewDate:z.string().max(10).default(''),notes:z.string().max(1000).default('')});
export const tenderSchema=z.object({id:z.string().max(100),title:z.string().min(1).max(160),reference:z.string().max(160),due:z.string().max(10),notes:z.string().max(2000),selectedFiles:z.array(z.string().max(100)).max(20),checks:z.array(z.string().max(160)).max(30)});
export const signatureSchema=z.object({id:z.string().max(100),name:z.string().min(1).max(120),title:z.string().max(160),email:z.string().max(160),phone:z.string().max(60)});
