import {z} from 'zod';
export const signupSchema=z.object({name:z.string().trim().min(2).max(120),business:z.string().trim().min(2).max(120),email:z.string().trim().email().max(160).transform(v=>v.toLowerCase()),password:z.string().min(12).max(128),confirmPassword:z.string().max(128)}).refine(v=>v.password===v.confirmPassword,{message:'Passwords must match',path:['confirmPassword']});
