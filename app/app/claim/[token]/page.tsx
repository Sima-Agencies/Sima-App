import { findClaim } from '../../../lib/project-claim';
import { ClaimPassword } from '../../../components/claim-password';
import { getChatGPTUser } from '../../chatgpt-auth';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' as const };

export default async function WorkspaceClaim({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const unavailable = <main className="client-project"><section className="panel"><h1>Invitation unavailable</h1><p>Ask SIMA for a new invitation.</p></section></main>;
  const grant = await findClaim(token);
  if (!grant) return unavailable;
  const user = await getChatGPTUser();
  const allowed = user?.emailVerified === true && user.email.toLowerCase() === grant.email.toLowerCase();
  return <main className="client-project"><section className="panel">
    <h1>Activate your SIMA workspace</h1>
    {allowed ? <><p>Your existing business profile and project assets are ready.</p><a className="btn primary" href={'/business?workspace=' + encodeURIComponent(grant.workspaceId)}>Open my Business Hub</a><ClaimPassword token={token}/></> :
      <><p>Sign in with the verified email address that received this invitation.</p><a className="btn primary" href={'/login?returnTo=' + encodeURIComponent('/claim/' + token)}>Sign in</a></>}
  </section></main>;
}
