import { getChatGPTUser } from '../../chatgpt-auth';
import { ProjectReview } from '../../../components/project-review';
import { jobReadiness } from '../../../lib/job-workflow';
import { canReviewProject, readProjectShare } from '../../../lib/project-share';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
const groupNotes: Record<string, string> = {
  Web: 'For websites and email.',
  Print: 'For printers and physical materials.',
  Social: 'For social media and messaging.',
  'Editable originals': 'Source files for future edits.',
};

export default async function ClientProjectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const share = await readProjectShare(token);
  if (!share) return <main className="client-project"><section className="panel"><h1>Project link unavailable</h1><p>Ask the project team for a current link.</p></section></main>;
  const { data, job, files, config } = share;
  const reviewer = canReviewProject(config, await getChatGPTUser());
  const base = '/api/project-share/' + token;
  const reviews = files.filter(file => file.group === 'Review');
  const final = files.filter(file => file.group !== 'Review');
  const pending = reviews.filter(file => !job.reviews?.some(review => review.fileId === file.id));
  const login = '/login?returnTo=' + encodeURIComponent('/project/' + token);
  const stage = job.status === 'completed' ? 'Complete' : jobReadiness(data, job).state === 'awaiting_deposit' ? 'Awaiting deposit' : pending.length ? 'Client review' : job.status === 'in_progress' ? 'In progress' : 'Planned';
  const profile = data.publicProfile.publishedUrl;
  const googleReview = data.publicProfile.googleReviewUrl;
  const fileRow = (file: (typeof files)[number]) => {
    const href = base + '?file=' + encodeURIComponent(file.id);
    return <div key={file.id} className="project-file"><strong>{file.name}</strong><span>
      {['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(file.mime) && <a href={href + '&preview=1'} target="_blank" rel="noreferrer">Preview</a>}
      <a href={href}>Download</a>
    </span></div>;
  };
  return <main className="client-project">
    <header><strong>{data.brand.business || 'Project team'}</strong>{profile && <a href={profile} rel="noreferrer">Business profile</a>}</header>
    <section className="panel">
      <small>{stage}</small><h1>{job.title}</h1>
      {config.note && <p>{config.note}</p>}
      {pending.length ? <a className="btn primary" href="#review">Review files</a> : final.length ? <a className="btn primary" href="#handover">Get final files</a> : null}
    </section>
    {!!config.documents.length && <details className="panel"><summary>Shared documents ({config.documents.length})</summary><p>Sign in with the customer email on each document.</p>{config.documents.map((document, index) => <p key={document}><a href={'/invoice/' + document}>Open document {index + 1}</a></p>)}</details>}
    {!!reviews.length && <details id="review" className="panel" open={!!pending.length}>
      <summary>Files for review ({reviews.length})</summary>
      {!reviewer && config.email && <p><a href={login}>Sign in with your invited email to review</a>. Previews and downloads are available here.</p>}
      {reviews.map(file => {
        const decision = job.reviews?.find(review => review.fileId === file.id);
        return <div key={file.id}>{fileRow(file)}{decision ?
          <p>{decision.decision === 'approved' ? 'Approved' : 'Changes requested'} · {decision.at.slice(0, 10)}{decision.note && ' · ' + decision.note}</p> :
          reviewer && <ProjectReview endpoint={base} fileId={file.id}/>}</div>;
      })}
    </details>}
    {!!final.length && <details id="handover" className="panel" open={!pending.length}>
      <summary>Final handover</summary>
      {final.reduce((sum, file) => sum + file.size, 0) <= 20000000 && <a className="btn" href={base + '?kit=1'}>Download final brand kit</a>}
      {Object.entries(groupNotes).map(([group, note]) => {
        const matching = final.filter(file => file.group === group);
        return matching.length > 0 && <div key={group}><h2>{group}</h2><p>{note}</p>{matching.map(fileRow)}</div>;
      })}
      {job.status === 'completed' && googleReview && <a href={googleReview} rel="noreferrer">Leave a Google review</a>}
    </details>}
    {share.link.workspaceId.startsWith('client-') && <details className="panel"><summary>Activate my workspace</summary><p>Use the separate activation link sent to your business email to open your existing Business Hub. Contact SIMA if you need a new invitation.</p></details>}
  </main>;
}
