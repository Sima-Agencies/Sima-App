import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin,audit} from '../../../../lib/admin';
import {adminWorkspace,shareableFiles,fileResponse} from '../../../../lib/admin-files';
import {storeVaultFile} from '../../../../lib/vault-storage';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { assetCategories } from '../../../../lib/asset-categories';
import { projectFileAllowed } from '../../../../lib/project-share';
import {getDb} from '../../../../db';
import {filePolicies, privateFiles} from '../../../../db/schema';
import {isSameOrigin, readBoundedJson} from '../../../../lib/request-security';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u)return new Response('Admin access required.',{status:403});try{const q=new URL(request.url).searchParams,key=q.get('workspace')||'',id=q.get('file')||'',files=await shareableFiles(key);if(!files.some(f=>f.id===id))return new Response('File is private or restricted.',{status:403});await audit(u,'shared-file:download',key+'/'+id,'Accessed a business-shared file.');return fileResponse(id);}catch{return new Response('File unavailable.',{status:404});}}
export async function POST(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u||!isSameOrigin(request))return Response.json({error:'Admin access required.'},{status:403});try{const key=new URL(request.url).searchParams.get('workspace')||'';await adminWorkspace(key);if(key.includes(':demo:'))throw Error('Demo uploads disabled.');const file=await storeVaultFile(request,key);await getDb().insert(filePolicies).values({fileId:file.id,visibility:'sima',setBy:u.userId,updatedAt:new Date().toISOString()});await audit(u,'shared-file:upload',key+'/'+file.id,'Delivered a non-sensitive file into the business vault.');return Response.json({ok:true,file});}catch(e){return Response.json({error:e instanceof Error?e.message:'Upload failed.'},{status:400});}}

export async function PATCH(request: Request) {
  const user = await getChatGPTUser();
  if (!user || !isSimaAdmin(user) || !isSameOrigin(request)) return Response.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const key = new URL(request.url).searchParams.get('workspace') || '';
    const body = z.object({ id: z.string().min(1).max(100), category: z.enum(assetCategories) }).parse(await readBoundedJson(request, 1500));
    const { data } = await adminWorkspace(key);
    if (key.includes(':demo:') || !projectFileAllowed(data, body.id) || !(await shareableFiles(key)).some(file => file.id === body.id)) {
      return Response.json({ error: 'This file is unavailable for admin filing.' }, { status: 403 });
    }
    await getDb().update(privateFiles).set({ category: body.category }).where(and(eq(privateFiles.id, body.id), eq(privateFiles.workspaceId, key)));
    await audit(user, 'shared-file:move', key + '/' + body.id, 'Moved shared asset to ' + body.category);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Unable to move this file.' }, { status: 400 });
  }
}
