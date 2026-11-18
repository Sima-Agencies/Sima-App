import {getChatGPTUser} from './chatgpt-auth';
import {BUSINESS_HOME} from '../lib/login-destination';
import {redirect} from 'next/navigation';
import {SignIn} from '../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{workspace?:string}>}) {
  const user=await getChatGPTUser();
  if(user){
    const {workspace}=await searchParams;
    redirect(workspace ? BUSINESS_HOME+'?workspace='+encodeURIComponent(workspace) : BUSINESS_HOME);
  }
  return <SignIn googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)}/>;
}
