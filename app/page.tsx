import { requireChatGPTUser } from './chatgpt-auth';
import Hub from './hub';
export const dynamic='force-dynamic';
export default async function Page(){const user=await requireChatGPTUser('/');return <Hub name={user.fullName||user.email||'Your workspace'} />;}
