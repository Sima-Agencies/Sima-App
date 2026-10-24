import { z } from 'zod';
import { and,eq } from 'drizzle-orm';
import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { workspaces } from '../../../db/schema';
import { emptyWorkspace,workspaceSchema } from '../../../lib/workspace';
import { isSameOrigin,readBoundedJson } from '../../../lib/request-security';
export const dynamic='force-dynamic';
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){
 const user=await getChatGPTUser();if(!user)return response({error:'Sign in to open your workspace.'},401);
 try{const rows=await getDb().select().from(workspaces).where(eq(workspaces.userId,user.userId)).limit(1);
 return response(rows[0]?{data:workspaceSchema.parse(JSON.parse(rows[0].data)),revision:rows[0].revision,updatedAt:rows[0].updatedAt}:{data:emptyWorkspace(),revision:0,updatedAt:null});
 }catch(error){console.error('Workspace read failed',error instanceof Error?error.message:'Unknown database error');return response({error:'Your workspace could not be loaded. Please try again.'},503);}
}
export async function PUT(request:Request){
 const user=await getChatGPTUser();if(!user)return response({error:'Sign in before saving.'},401);
 if(!isSameOrigin(request))return response({error:'This request must come from your Sima workspace.'},403);
 try{const raw=await readBoundedJson(request,2000000);
 const parsed=z.object({revision:z.number().int().min(0),data:workspaceSchema}).safeParse(raw);
 if(!parsed.success)return response({error:'Some information is invalid or too large. Please review your changes.'},400);
 const {data,revision}=parsed.data;const updatedAt=new Date().toISOString();const db=getDb();
 const changed=revision===0?await db.insert(workspaces).values({userId:user.userId,data:JSON.stringify(data),revision:1,updatedAt}).onConflictDoNothing().returning({revision:workspaces.revision})
 :await db.update(workspaces).set({data:JSON.stringify(data),revision:revision+1,updatedAt}).where(and(eq(workspaces.userId,user.userId),eq(workspaces.revision,revision))).returning({revision:workspaces.revision});
 if(!changed.length)return response({error:'A newer workspace was saved in another tab. Export your current data before reloading to avoid losing unsaved edits.'},409);
 return response({revision:changed[0].revision,updatedAt});
 }catch(error){if(error instanceof SyntaxError||(error instanceof Error&&error.message==='invalid_json'))return response({error:'Invalid data format.'},400);if(error instanceof Error&&error.message==='payload_too_large')return response({error:'Workspace is too large.'},413);console.error('Workspace save failed',error instanceof Error?error.message:'Unknown database error');return response({error:'Your changes could not be saved. Please retry.'},503);}
}
