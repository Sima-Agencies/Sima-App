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
 const bytes=new Uint8Array(await file.arrayBuffer());let mime='';if(new TextDecoder().decode(bytes.slice(0,5))==='%PDF-')mime='application/pdf';else if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)mime='image/png';else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)mime='image/jpeg';else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP')mime='image/webp';else if(bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===3&&bytes[3]===4&&/\.(zip|docx|xlsx|pptx)$/i.test(file.name))mime='application/octet-stream';else if(new TextDecoder().decode(bytes.slice(0,4))==='%!PS'&&/\.(eps|ps)$/i.test(file.name))mime='application/octet-stream';else if(new TextDecoder().decode(bytes.slice(0,4))==='8BPS'&&/\.psd$/i.test(file.name))mime='application/octet-stream';else if(new TextDecoder().decode(bytes.slice(4,8))==='ftyp'&&/\.mp4$/i.test(file.name))mime='video/mp4';else if(/\.(ttf|otf|woff|woff2)$/i.test(file.name)&&(['wOFF','wOF2','OTTO'].includes(new TextDecoder().decode(bytes.slice(0,4)))||(bytes[0]===0&&bytes[1]===1&&bytes[2]===0&&bytes[3]===0)))mime='application/octet-stream';else throw Error('Choose a supported image, PDF, Office, font, MP4 or design package.');
 const db=getDb(),existing=await db.select().from(privateFiles).where(eq(privateFiles.workspaceId,key));if(existing.length>=100||existing.reduce((n,f)=>n+f.size,0)+file.size>100000000)throw Error('Business file storage limit reached.');
 const record={id:crypto.randomUUID(),workspaceId:key,name:file.name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,160),mime,size:file.size,category,createdAt:new Date().toISOString()};await env.BUCKET.put('vault/'+record.id,bytes,{httpMetadata:{contentType:mime}});try{await db.insert(privateFiles).values(record);}catch(e){await env.BUCKET.delete('vault/'+record.id);throw e;}return record;
}
