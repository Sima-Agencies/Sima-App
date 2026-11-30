import {getChatGPTUser} from '../../chatgpt-auth';
import {isSameOrigin} from '../../../lib/request-security';
import {readTenderFeed,refreshTenderFeed} from '../../../lib/tender-feed-service';
import {isOpenTender,matchTender} from '../../../lib/tenders';
import {resolveWorkspace} from '../../../lib/workspace-access';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 try{
  const feed=await readTenderFeed();
  const params=new URL(request.url).searchParams;
  const headers={'Cache-Control':'public, max-age=60'};
  if(params.get('summary')==='1'){
   const now=Date.now();
   const open=feed.notices.filter(notice=>isOpenTender(notice,now)&&matchTender(notice,(params.get('q')||'').slice(0,600),(params.get('province')||'').slice(0,100)).matches);
   const closing=open.filter(notice=>Date.parse(notice.closesAt)<=now+7*86400000).length;
   return Response.json({open:open.length,closing,checkedAt:feed.checkedAt,partial:feed.partial,unavailable:Boolean(feed.error)},{headers});
  }
  return Response.json(feed,{headers});
 }
 catch{return Response.json({error:'The tender feed could not be loaded.'},{status:503});}
}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in to check for new tenders.'},{status:401});
 if(!isSameOrigin(request))return Response.json({error:'Open this action from your workspace.'},{status:403});
 try{const access=await resolveWorkspace(request,user);if(!['owner','editor'].includes(access.role))return Response.json({error:'Your role cannot refresh the feed.'},{status:403});return Response.json(await refreshTenderFeed());}
 catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to check for tenders.'},{status:503});}
}
