import {getChatGPTUser} from './chatgpt-auth';
import {BUSINESS_HOME} from '../lib/login-destination';
import {redirect} from 'next/navigation';
import {SignIn} from '../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const user=await getChatGPTUser();
  if(user){
    // Keep older links such as /?view=finance&tab=Invoices pointing at the same section.
    const params=await searchParams,query=new URLSearchParams();
    for(const key of ['workspace','view','tab','job']){const value=params[key];if(typeof value==='string'&&value)query.set(key,value.slice(0,120));}
    redirect(query.size?BUSINESS_HOME+'?'+query.toString():BUSINESS_HOME);
  }
  return <SignIn googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)}/>;
}
