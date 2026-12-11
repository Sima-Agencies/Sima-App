import {and,eq} from 'drizzle-orm';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin,audit} from '../../../../lib/admin';
import {adminWorkspace} from '../../../../lib/admin-files';
import {brandSchema,workspaceSchema} from '../../../../lib/workspace';
import {profileDraftSchema} from '../../../../lib/profile-schema';
import {getDb} from '../../../../db';
import {workspaces} from '../../../../db/schema';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {z} from 'zod';
import {serializeWorkspace} from '../../../../lib/workspace-storage';
const schema=z.object({workspace:z.string().min(1).max(200),revision:z.number().int(),brand:brandSchema.pick({logo:true,primary:true,accent:true,font:true}),cover:profileDraftSchema.shape.cover,reason:z.string().trim().min(5).max(500)});
export async function GET(request:Request){const u=await getChatGPTUser();if(!u||!isSimaAdmin(u))return Response.json({error:'Admin access required'},{status:403});try{const {row,data}=await adminWorkspace(new URL(request.url).searchParams.get('workspace')||'');return Response.json({brand:{logo:data.brand.logo,primary:data.brand.primary,accent:data.brand.accent,font:data.brand.font},cover:data.publicProfile.cover||'',revision:row.revision},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Business unavailable'},{status:404});}}
export async function PUT(request:Request){const u=await getChatGPTUser();if(!u||!isSimaAdmin(u)||!isSameOrigin(request))return Response.json({error:'Admin access required'},{status:403});try{const b=schema.parse(await readBoundedJson(request,750000));if(b.workspace.includes(':demo:'))throw Error('Demo records cannot be edited');const {row,data}=await adminWorkspace(b.workspace);if(row.revision!==b.revision)return Response.json({error:'The client made changes. Reload the brand kit before saving.'},{status:409});
 const next=workspaceSchema.parse({...data,brand:{...data.brand,...b.brand},publicProfile:{...data.publicProfile,...b.brand,cover:b.cover}});
 const changed=await getDb().update(workspaces).set({data:serializeWorkspace(next),revision:row.revision+1,updatedAt:new Date().toISOString()}).where(and(eq(workspaces.userId,b.workspace),eq(workspaces.revision,row.revision))).returning({id:workspaces.userId});if(!changed.length)return Response.json({error:'Workspace changed. Reload and retry.'},{status:409});await audit(u,'client-brand:update',b.workspace,b.reason);return Response.json({ok:true});}catch{return Response.json({error:'Unable to save. Check the brand fields and try again.'},{status:400});}}
