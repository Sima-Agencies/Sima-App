import {env} from 'cloudflare:workers';
import {eq} from 'drizzle-orm';
import {getDb} from '../db';
import {workspaces,privateFiles,filePolicies} from '../db/schema';
import {workspaceSchema} from './workspace';
import {restrictedFileIds} from './admin-insights';
export async function adminWorkspace(key:string){const [row]=await getDb().select().from(workspaces).where(eq(workspaces.userId,key)).limit(1);if(!row)throw Error('Business unavailable.');return {row,data:workspaceSchema.parse(JSON.parse(row.data))};}
export async function shareableFiles(key:string){const {data}=await adminWorkspace(key),blocked=restrictedFileIds(data),db=getDb();for(const scan of data.financialScans)blocked.add(scan.fileId);for(const filing of data.taxFilings)if(filing.evidenceFileId)blocked.add(filing.evidenceFileId);const files=await db.select().from(privateFiles).where(eq(privateFiles.workspaceId,key)),policies=await db.select().from(filePolicies);const shared=new Set(policies.filter(p=>p.visibility==='sima').map(p=>p.fileId));return files.filter(f=>shared.has(f.id)&&!blocked.has(f.id));}
export async function fileResponse(id:string){const [file]=await getDb().select().from(privateFiles).where(eq(privateFiles.id,id)).limit(1);const object=file&&env.BUCKET?await env.BUCKET.get('vault/'+id):null;if(!file||!object)return new Response('File unavailable.',{status:404});return new Response(object.body,{headers:{'Content-Type':file.mime,'Content-Disposition':`attachment; filename="${file.name.replace(/[^a-zA-Z0-9 ._-]/g,'_')}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});}
