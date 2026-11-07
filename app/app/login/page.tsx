import {safeLoginDestination} from '../../lib/login-destination';
import {SignIn} from '../../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string,returnTo?:string}>}){const p=await searchParams;return <SignIn returnTo={safeLoginDestination(p.returnTo)} googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)} error={p.error?'Google sign-in could not be completed. Please try again or use your existing account.':''}/>;}
