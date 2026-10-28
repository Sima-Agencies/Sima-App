import {assetCategories} from './asset-categories';
import {env} from 'cloudflare:workers';
import {eq} from 'drizzle-orm';
import {getDb} from '../db';
import {privateFiles} from '../db/schema';
import {readBoundedBytes} from './request-security';
export async function storeVaultFile(request:Request,key:string){
 if(!env.BUCKET)throw Error('File storage is not connected.');
 const bytesBody=await readBoundedBytes(request,8500000);const form=await new Request(request.url,{method:'POST',headers:{'Content-Type':request.headers.get('content-type')||''},body:bytesBody}).formData(),file=form.get('file'),category=String(form.get('category')||'Documents');
 if(!(file instanceof File)||!file.size||file.size>8000000||!(assetCategories as readonly string[]).includes(category))throw Error('Use a PDF or image up to 8 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());let mime='';if(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')mime='application/pdf';else if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)mime='image/png';else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)mime='image/jpeg';else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP')mime='image/webp';else throw Error('Use a PDF, PNG, JPEG or WebP file.');
 const db=getDb(),existing=await db.select().from(privateFiles).where(eq(privateFiles.workspaceId,key));if(existing.length>=100||existing.reduce((n,f)=>n+f.size,0)+file.size>100000000)throw Error('Business file storage limit reached.');
 const record={id:crypto.randomUUID(),workspaceId:key,name:file.name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,160),mime,size:file.size,category,createdAt:new Date().toISOString()};await env.BUCKET.put('vault/'+record.id,bytes,{httpMetadata:{contentType:mime}});try{await db.insert(privateFiles).values(record);}catch(e){await env.BUCKET.delete('vault/'+record.id);throw e;}return record;
}
