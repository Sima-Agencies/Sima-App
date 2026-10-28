import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin,audit} from '../../../../lib/admin';
export const dynamic='force-dynamic';
export async function GET(){const user=await getChatGPTUser();if(!user||!isSimaAdmin(user))return Response.json({error:'Administrator access required.'},{status:403});
 const names=['sima_ai_rate_limits','sima_business_connections','sima_business_records','sima_business_reviews','sima_file_policies','sima_group_memberships','sima_hub_accounts','sima_hub_audit','sima_hub_users','sima_invoice_shares','sima_private_files','sima_support_groups','sima_workspace_access','sima_workspaces'];const tables:Record<string,unknown[]>={};for(const name of names){const r=await env.DB!.prepare('SELECT * FROM '+name).all();tables[name]=r.results;}
 if(tables.sima_private_files.length)return Response.json({error:'Private files must be exported through their authenticated vault downloads before migration.',fileCount:tables.sima_private_files.length},{status:409});
 await audit(user,'migration:export','platform','Owner requested full platform migration to Sima-controlled hosting.');return Response.json({format:'sima-migration-v1',exportedAt:new Date().toISOString(),tables},{headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
}
