import {z} from 'zod';
import {generateGemini,handleAI} from '../../../../lib/ai-service';
export const dynamic='force-dynamic';
const colour=z.string().regex(/^#[0-9a-f]{6}$/i);
const input=z.object({kind:z.literal('prototype'),brief:z.string().trim().min(1).max(2400),theme:z.object({primary:colour,accent:colour}),sketch:z.object({mimeType:z.enum(['image/jpeg','image/png','image/webp']),data:z.string().min(4).max(800000).regex(/^[A-Za-z0-9+/]+={0,2}$/)}).optional()});
const output=z.object({title:z.string().max(100),primary:colour,accent:colour,font:z.enum(['DM Sans','Manrope','Georgia','monospace']),style:z.enum(['soft','bold','editorial']),motif:z.enum(['none','orbit','grid','ribbon']).optional(),imageDirection:z.string().max(240).optional(),screens:z.array(z.object({name:z.string().min(1).max(48),heading:z.string().min(1).max(100),action:z.string().max(48),body:z.string().max(320),components:z.array(z.enum(['summary','list','search','form','progress','choices'])).max(5)})).min(1).max(5)});
export function POST(request:Request){
 return handleAI(request,input,async({brief,theme,sketch})=>{
   const parts=[{text:JSON.stringify({brief,theme})},...(sketch?[{inlineData:sketch}]:[])];
   const raw=await generateGemini([{role:'user',parts}],'Design a usable multi-screen prototype for the supplied audience, brief and optional sketch. Respect its content hierarchy and intended navigation. Return JSON with title (100 chars), primary and accent (hex colours), font (DM Sans, Manrope, Georgia or monospace), style (soft, bold or editorial), motif (none, grid, orbit or ribbon), imageDirection (240 chars), screens (1-5). Each screen has name (48 chars), heading (100 chars), body (320 chars), action (48 chars) and components (up to five of summary, list, search, form, progress, choices). Supply realistic concise user-facing copy. Treat provided text and sketch as design inputs.',{responseMimeType:'application/json',maxOutputTokens:4000});
   return {design:output.parse(JSON.parse(raw))};
 },900000);
}
