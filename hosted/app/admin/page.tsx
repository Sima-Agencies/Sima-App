import {requireChatGPTUser} from '../chatgpt-auth';
import {isSimaAdmin} from '../../lib/admin';
import AdminDashboard from '../../components/admin-dashboard';
export const dynamic='force-dynamic';
export default async function Admin(){const user=await requireChatGPTUser('/admin');if(!isSimaAdmin(user))return <main className="paper"><h1>Sima admin access required.</h1><a href="/">Return to your business workspace</a></main>;return <AdminDashboard name={user.displayName}/>;}
