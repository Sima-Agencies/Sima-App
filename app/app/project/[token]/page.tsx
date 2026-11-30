import { getChatGPTUser } from '../../chatgpt-auth';
import { ProjectReview } from '../../../components/project-review';
import { ClientDeliveryTabs } from '../../../components/client-delivery-tabs';
import { jobReadiness } from '../../../lib/job-workflow';
import { canReviewProject, deliveredProjectFiles, readProjectShare } from '../../../lib/project-share';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
const groupNotes: Record<string, string> = {
  Web: 'For websites and email.',
  Print: 'For printers and physical materials.',
  Social: 'For social media and messaging.',
  'Editable originals': 'Source files for future edits.',
  Approved: 'Files approved during review.',
};
const images = ['image/png', 'image/jpeg', 'image/webp'];

export default async function ClientProjectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const share = await readProjectShare(token);
  if (!share) return <main className="client-project"><section className="panel"><h1>Project link unavailable</h1><p>Ask the project team for a current link.</p></section></main>;
  const { data, job, files, config } = share;
  const user = await getChatGPTUser();
  const reviewer = canReviewProject(config, user);
  const base = '/api/project-share/' + token;
  const reviewVersions = files.filter(file => file.group === 'Review');
  const final = deliveredProjectFiles(files, job);
  const pending = reviewVersions.filter(file => !job.reviews?.some(review => review.fileId === file.id));
  const history = (job.reviews || []).filter(review => files.some(file => file.id === review.fileId));
  const current = pending[0];
  const login = '/login?returnTo=' + encodeURIComponent('/project/' + token);
  const stage = pending.length ? 'Client review' : final.length ? 'Final handover' : job.status === 'completed' ? 'Complete' : jobReadiness(data, job).state === 'awaiting_deposit' ? 'Awaiting deposit' : job.status === 'in_progress' ? 'In progress' : 'Planned';
  const step = stage === 'Client review' ? 5 : stage === 'Final handover' || stage === 'Complete' ? 6 : stage === 'In progress' ? 4 : stage === 'Awaiting deposit' ? 3 : 2;
  const profile = data.publicProfile.publishedUrl;
  const googleReview = data.publicProfile.googleReviewUrl;
  const fileHref = (id: string) => base + '?file=' + encodeURIComponent(id);
  const fileRow = (file: (typeof files)[number]) => {
    const href = fileHref(file.id);
    return <div key={file.id} className="project-file"><strong>{file.name}</strong><span>
      {[...images, 'application/pdf'].includes(file.mime) && <a href={href + '&preview=1'} target="_blank" rel="noreferrer">Preview</a>}
      <a href={href} aria-label={'Download ' + file.name}>Download</a>
    </span></div>;
  };
  const controls = (id: string) => reviewer ? <ProjectReview endpoint={base} fileId={id}/> : config.email ? <a className="btn primary" href={login}>Sign in to approve or request changes</a> : null;

  return <main className="client-project delivery-page">
    <header className="client-delivery-header">
      <strong>{data.brand.business || 'Project team'}</strong> {profile && <a href={profile} rel="noreferrer">View business profile</a>}
      <h1>{job.title}</h1><span>Step {step} of 6</span> · {stage}
      {config.note && <p>{config.note}</p>}
    </header>
    {current && <section className="panel client-review-focus">
      <small className="eyebrow">YOUR TURN</small><h2>Review {current.name}</h2>
      {images.includes(current.mime) && <a href={fileHref(current.id) + '&preview=1'} target="_blank" rel="noreferrer"><img className="client-review-preview" src={fileHref(current.id) + '&preview=1'} alt={current.name}/></a>}
      {fileRow(current)}{controls(current.id)}
      {reviewer && <p>Your response is saved with your name, the time and the file version.</p>}
    </section>}
    <ClientDeliveryTabs
      files={<>
        {pending.length > 1 && <details open><summary>More files to review ({pending.length - 1})</summary>{pending.slice(1).map(file => <div key={file.id}>{fileRow(file)}{reviewer && controls(file.id)}</div>)}</details>}
        {final.length > 0 && <section id="handover"><h2>Final brand kit</h2>
          {final.reduce((sum, file) => sum + file.size, 0) <= 20000000 && <a className="btn primary" href={base + '?kit=1'}>Download final brand kit</a>}
          {Object.entries(groupNotes).map(([group, note]) => {
            const items = final.filter(file => file.group === group);
            return items.length > 0 && <details key={group} open={group === 'Approved' || final.length <= 3}><summary>{group} ({items.length})</summary><p>{note}</p>{items.map(fileRow)}</details>;
          })}
          {job.status === 'completed' && googleReview && <a href={googleReview} rel="noreferrer">Leave a Google review</a>}
        </section>}
        {!files.length && <p>No files have been shared on this page yet.</p>}
        {!pending.length && !final.length && !!files.length && <p>The team is preparing the next version.</p>}
      </>}
      documents={config.documents.length ? <><p>Sign in with the customer email on each document.</p>{config.documents.map((document, index) => <p key={document}><a href={'/invoice/' + document}>Open document {index + 1}</a></p>)}</> : <p>No project documents shared.</p>}
      history={history.length ? history.map(review => <article key={review.fileId} className="shared-record"><b>{review.fileName || files.find(file => file.id === review.fileId)?.name}</b><p>{review.decision === 'approved' ? 'Approved' : 'Changes requested'} · {review.at.slice(0, 10)}{review.note && ' · ' + review.note}</p></article>) : <p>No review decisions yet.</p>}
    />
    {share.link.workspaceId.startsWith('client-') && <details className="panel"><summary>Activate my workspace</summary><p>Use the separate activation link sent to your business email to open your existing Business Hub. Contact SIMA if you need a new invitation.</p></details>}
  </main>;
}
