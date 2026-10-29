import {env} from '@sima/runtime';
export const dynamic='force-dynamic';
export async function GET(){try{await env.DB.prepare('SELECT 1 AS ok').first();return Response.json({service:'Sima Business Hub',status:'ready',version:'1.0.0'},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({service:'Sima Business Hub',status:'unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}}
