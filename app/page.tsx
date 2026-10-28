import {getChatGPTUser} from './chatgpt-auth';
import Hub from './hub';
import {isSimaAdmin} from '../lib/admin';
import {PublicHubPreview} from '../components/public-hub-preview';
export const dynamic='force-dynamic';
export default async function Page(){const user=await getChatGPTUser();if(!user)return <PublicHubPreview/>;return <Hub name={user.fullName||user.email||'Your workspace'} isAdmin={isSimaAdmin(user)}/>;}
