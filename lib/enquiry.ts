import {z} from 'zod';
export const enquirySchema=z.object({name:z.string().trim().min(1).max(120),email:z.string().email().max(160),phone:z.string().max(50),body:z.string().trim().min(5).max(2000),consent:z.literal(true),website:z.literal('')});
