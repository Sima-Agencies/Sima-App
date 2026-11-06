import {getChatGPTUser} from './chatgpt-auth';
import {isSimaAdmin} from '../lib/admin';
import {redirect} from 'next/navigation';
import {SignIn} from '../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{workspace?:string}>}){const params=await searchParams;const target=params.workspace?'/business?workspace='+encodeURIComponent(params.workspace):'/business';const user=await getChatGPTUser();if(user)redirect(params.workspace?target:isSimaAdmin(user)?'/admin':'/business');return <SignIn returnTo={target} googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)}/>;}
