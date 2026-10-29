import {published,feedback} from '../../../lib/published';
import {getSimaUser} from '../../auth';
import ProfileView from '../../../components/public-profile-view';
export const dynamic='force-dynamic';
export default async function ProfilePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params,p=await published(slug);if(!p)return <main className="missing"><h1>This business profile is not published.</h1><p>Ask the business for its latest profile link.</p><a href="/">Sima Business Profiles</a></main>;return <ProfileView profile={p.profile} reviews={await feedback(p.id)} signedIn={!!await getSimaUser()}/>;}
