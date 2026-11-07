import {requireChatGPTUser} from '../chatgpt-auth';
import Hub from '../hub';
import {isSimaAdmin} from '../../lib/admin';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{view?:string}>}){const params=await searchParams;const selected=params.view;const initialView=selected==='create'?'create':selected==='crm'?'crm':selected==='finance'?'finance':'home';const user=await requireChatGPTUser('/business');return <Hub initialView={initialView} name={user.fullName||user.email} isAdmin={isSimaAdmin(user)}/>;}
