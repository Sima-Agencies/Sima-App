import {eq,and} from 'drizzle-orm';
import {getDb} from '../../../db';
import {businessRecords} from '../../../db/schema';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveWorkspace} from '../../../lib/workspace-access';
export const dynamic='force-dynamic';
export async function GET(request:Request){const u=await getChatGPTUser();if(!u)return Response.json({error:'Sign in required.'},{status:401});try{const a=await resolveWorkspace(request,u);if(a.role==='sima')throw Error();const records=await getDb().select().from(businessRecords).where(and(eq(businessRecords.workspaceId,a.key),eq(businessRecords.audience,'client')));return Response.json({records},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Access denied.'},{status:403});}}
