import {getChatGPTUser} from '../../chatgpt-auth';
import {isSameOrigin} from '../../../lib/request-security';
import {readTenderFeed,refreshTenderFeed} from '../../../lib/tender-feed-service';
import {resolveWorkspace} from '../../../lib/workspace-access';
export const dynamic='force-dynamic';
export async function GET(){
 try{return Response.json(await readTenderFeed()||{notices:[],checkedAt:'',scanned:0,partial:false,windowFrom:''},{headers:{'Cache-Control':'public, max-age=60'}});}
 catch{return Response.json({error:'The tender feed could not be loaded.'},{status:503});}
}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in to check for new tenders.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Open this action from your workspace.'},{status:403});
 try{const access=await resolveWorkspace(request,user);if(!['owner','editor'].includes(access.role))return Response.json({error:'Your role cannot refresh the feed.'},{status:403});return Response.json(await refreshTenderFeed());}
 catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to check for tenders.'},{status:503});}
}
