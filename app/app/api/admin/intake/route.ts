import {env} from 'cloudflare:workers';
import {eq} from 'drizzle-orm';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {isSimaAdmin,audit} from '../../../../lib/admin';
import {getDb} from '../../../../db';
import {workspaces,workspaceAccess} from '../../../../db/schema';
import {intakeSchema,intakeWorkspace} from '../../../../lib/client-intake';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {serializeWorkspace} from '../../../../lib/workspace-storage';
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user||!isSimaAdmin(user)||!isSameOrigin(request))return Response.json({error:'SIMA administrator access required.'},{status:403});
 try{const input=intakeSchema.parse(await readBoundedJson(request,6000)),key='client-'+input.id,db=getDb(),at=new Date().toISOString();
 const [existing]=await db.select().from(workspaces).where(eq(workspaces.userId,key)).limit(1);
 if(existing)return Response.json({error:'This intake has already been saved. Refresh the client directory.'},{status:409});
 if(input.email===user.email.toLowerCase())return Response.json({error:'Use the client’s email address, rather than your administrator email.'},{status:400});
 await db.batch([db.insert(workspaces).values({userId:key,data:serializeWorkspace(intakeWorkspace(input,at)),revision:1,updatedAt:at}),db.insert(workspaceAccess).values({id:crypto.randomUUID(),workspaceId:key,email:input.email,role:'owner',createdAt:at}),db.insert(workspaceAccess).values({id:crypto.randomUUID(),workspaceId:key,email:user.email.toLowerCase(),role:'sima',createdAt:at})]);
 await audit(user,'client:intake',key,'Created client service workspace: '+input.service);
 return Response.json({ok:true,workspace:key,url:new URL('/?workspace='+encodeURIComponent(key),new URL(request.url).origin).href},{status:201});
 }catch{return Response.json({error:'Unable to create client. Check the details and retry.'},{status:400});}
}
