import {requireChatGPTUser} from '../chatgpt-auth';
import Hub from '../hub';
import {isSimaAdmin} from '../../lib/admin';
import {isWorkspaceView} from '../../lib/workspace-navigation';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{view?:string,tab?:string,workspace?:string,job?:string}>}){const params=await searchParams;const initialView=isWorkspaceView(params.view)?params.view:'home';const query=new URLSearchParams();if(params.workspace)query.set('workspace',params.workspace);if(isWorkspaceView(params.view))query.set('view',params.view);if(params.job&&/^[a-zA-Z0-9_-]{1,100}$/.test(params.job))query.set('job',params.job);if(params.tab)query.set('tab',params.tab.slice(0,80));const user=await requireChatGPTUser('/business'+(query.size?'?'+query.toString():''));return <Hub initialView={initialView} name={user.fullName||user.email} isAdmin={isSimaAdmin(user)}/>;}
