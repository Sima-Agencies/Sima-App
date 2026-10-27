import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin,audit} from '../../../../lib/admin';
import {adminWorkspace,shareableFiles,fileResponse} from '../../../../lib/admin-files';
import {storeVaultFile} from '../../../../lib/vault-storage';
import {getDb} from '../../../../db';
import {filePolicies} from '../../../../db/schema';
import {isSameOrigin} from '../../../../lib/request-security';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u)return new Response('Admin access required.',{status:403});try{const q=new URL(request.url).searchParams,key=q.get('workspace')||'',id=q.get('file')||'',files=await shareableFiles(key);if(!files.some(f=>f.id===id))return new Response('File is private or restricted.',{status:403});await audit(u,'shared-file:download',key+'/'+id,'Accessed a business-shared file.');return fileResponse(id);}catch{return new Response('File unavailable.',{status:404});}}
export async function POST(request:Request){const u=await getChatGPTUser();if(!isSimaAdmin(u)||!u||!isSameOrigin(request))return Response.json({error:'Admin access required.'},{status:403});try{const key=new URL(request.url).searchParams.get('workspace')||'';await adminWorkspace(key);if(key.includes(':demo:'))throw Error('Demo uploads disabled.');const file=await storeVaultFile(request,key);await getDb().insert(filePolicies).values({fileId:file.id,visibility:'sima',setBy:u.userId,updatedAt:new Date().toISOString()});await audit(u,'shared-file:upload',key+'/'+file.id,'Delivered a non-sensitive file into the business vault.');return Response.json({ok:true});}catch(e){return Response.json({error:e instanceof Error?e.message:'Upload failed.'},{status:400});}}
