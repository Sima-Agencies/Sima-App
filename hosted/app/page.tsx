import {getChatGPTUser} from './chatgpt-auth';
import {isSimaAdmin} from '../lib/admin';
import {redirect} from 'next/navigation';
import {SignIn} from '../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default async function Page(){const user=await getChatGPTUser();if(user)redirect(isSimaAdmin(user)?'/admin':'/business');return <SignIn googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)}/>;}
