import {getChatGPTUser} from './chatgpt-auth';
import Hub from './hub';
import {isSimaAdmin} from '../lib/admin';
import HubLogin from '../components/hub-login';
export const dynamic='force-dynamic';
export default async function Page(){const user=await getChatGPTUser();if(!user)return <HubLogin/>;return <Hub name={user.fullName||user.email||'Your workspace'} isAdmin={isSimaAdmin(user)}/>;}
