import {env} from 'cloudflare:workers';
import {eq,and} from 'drizzle-orm';
import {getDb} from '../../../db';
import {privateFiles} from '../../../db/schema';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
import {isSameOrigin,readBoundedBytes} from '../../../lib/request-security';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});try{const a=await resolveWorkspace(request,u);if(a.role==='sima')return Response.json({error:'These business files are private.'},{status:403});const files=await getDb().select().from(privateFiles).where(eq(privateFiles.workspaceId,a.key));return Response.json({files,configured:!!env.BUCKET},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'File access denied.'},{status:403});}}
export async function POST(request:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});if(!isSameOrigin(request))return Response.json({error:'Invalid origin.'},{status:403});
 try{const a=await resolveWorkspace(request,u);if(!['owner','editor'].includes(a.role))return Response.json({error:'Your role cannot upload files.'},{status:403});if(!env.BUCKET)return Response.json({error:'File storage is not connected.'},{status:503});
 if(Number(request.headers.get('content-length')||0)>8500000)return Response.json({error:'Use a file smaller than 8 MB.'},{status:413});
 const bytesBody=await readBoundedBytes(request,8500000);const form=await new Request(request.url,{method:'POST',headers:{'Content-Type':request.headers.get('content-type')||''},body:bytesBody}).formData(),file=form.get('file'),category=String(form.get('category')||'Documents');if(!(file instanceof File)||file.size>8000000||!file.size||!['Documents','Photos','Brand kit'].includes(category))throw Error();
 const bytes=new Uint8Array(await file.arrayBuffer());let mime='';if(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')mime='application/pdf';else if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)mime='image/png';else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)mime='image/jpeg';else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP')mime='image/webp';else return Response.json({error:'Upload a PDF, PNG, JPEG or WebP file.'},{status:400});
 const db=getDb(),existing=await db.select().from(privateFiles).where(eq(privateFiles.workspaceId,a.key));if(existing.length>=100||existing.reduce((n,f)=>n+f.size,0)+file.size>100000000)return Response.json({error:'This workspace has reached its 100 MB / 100-file vault limit.'},{status:400});
 const id=crypto.randomUUID(),name=file.name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,160),createdAt=new Date().toISOString();
 await env.BUCKET.put('vault/'+id,bytes,{httpMetadata:{contentType:mime}});
 try{await db.insert(privateFiles).values({id,workspaceId:a.key,name,mime,size:file.size,category,createdAt});}catch(e){await env.BUCKET.delete('vault/'+id);throw e;}
 return Response.json({file:{id,name,mime,size:file.size,category,createdAt}});
 }catch{return Response.json({error:'Unable to upload this file. Check its format, size and your workspace access.'},{status:400});}
}
