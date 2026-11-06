import {SignIn} from '../../components/sign-in';
import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export default function Page(){return <SignIn initialMode="signup" googleReady={!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)}/>;}
