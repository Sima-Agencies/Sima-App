import {getSimaUser} from '../auth';
export default async function Logout(){return <main className="paper"><h1>Sign out of your workspace?</h1><form action="/api/auth/logout" method="post"><button className="btn primary">Sign out</button></form><a href="/">Return to my business</a></main>;}
