import {desc,eq,ne,sql} from 'drizzle-orm';
import {getDb} from '../../../../db';
import {businessConnections,workspaces} from '../../../../db/schema';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin} from '../../../../lib/admin';
export const dynamic='force-dynamic';
export async function GET(){
 const user=await getChatGPTUser();if(!user||!isSimaAdmin(user))return Response.json({error:'Admin access required.'},{status:403});
 const rows=await getDb().select({id:businessConnections.id,workspaceId:businessConnections.workspaceId,provider:businessConnections.provider,status:businessConnections.status,updatedAt:businessConnections.updatedAt,business:sql<string>`coalesce(case when json_valid(${workspaces.data}) then json_extract(${workspaces.data}, '$.brand.business') else null end, 'Business workspace')`}).from(businessConnections).leftJoin(workspaces,eq(workspaces.userId,businessConnections.workspaceId)).where(ne(businessConnections.provider,'identity')).orderBy(desc(businessConnections.updatedAt)).limit(200);
 // Identity details stay with the business. The operations queue exposes request metadata only.
 return Response.json({records:rows,limit:200},{headers:{'Cache-Control':'no-store'}});
}
