'use client';
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, Link2, ScanLine, SearchCheck, Star, Palette } from 'lucide-react';
import { invoiceAmounts } from '../lib/business-suite';
import { monthlyCashTrend } from '../lib/business-visuals';
import { jobReadiness } from '../lib/job-workflow';
import { defaultTenderKeywords } from '../lib/tenders';
import { money, type Workspace } from '../lib/workspace';
import { CustomizableBlock } from './workspace-layout';

const shortcuts = [
  { id: 'jobs', title: 'Job cards', description: 'Quote to handover', icon: BriefcaseBusiness, view: 'jobs', tab: undefined },
  { id: 'tenders', title: 'Tenders', description: 'Find open opportunities', icon: SearchCheck, view: 'growth', tab: 'Tenders' },
  { id: 'scan', title: 'Scan documents', description: 'Capture or upload', icon: ScanLine, view: 'finance', tab: 'Scan documents' },
  { id: 'clients', title: 'Client pages', description: 'Share review links', icon: Link2, view: 'projects', tab: 'Sima projects' },
  { id: 'design', title: 'Design templates', description: 'Start from a design', icon: Palette, view: 'create', tab: 'Graphics' },
] as const;

type TenderSummary = { open: number; closing: number; checkedAt: string; partial: boolean; unavailable: boolean };

function HomeTenders({ keywords, province, onOpen }: { keywords: string; province: string; onOpen: () => void }) {
  const [summary, setSummary] = useState<TenderSummary | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const view = window.matchMedia('(max-width: 1100px), (hover: none) and (max-width: 1366px)');
    let controller: AbortController | undefined;
    function load() {
      if (!view.matches || controller) return;
      controller = new AbortController();
      const signal = controller.signal;
      const params = new URLSearchParams({ summary: '1', q: keywords, province });
      fetch('/api/tenders?' + params, { signal }).then(async response => {
        if (!response.ok) throw Error('Tender summary unavailable');
        const value = await response.json() as TenderSummary;
        if (!signal.aborted) setSummary(value);
      }).catch(() => { if (!signal.aborted) setFailed(true); });
    }
    load();
    view.addEventListener('change', load);
    return () => { view.removeEventListener('change', load); controller?.abort(); };
  }, [keywords, province]);
  return <button type="button" className="sima-home-tenders panel" onClick={onOpen}>
    <span className="sima-tender-icon"><SearchCheck size={22}/></span>
    <span className="sima-tender-copy"><b>Tenders</b><small>{failed ? 'Saved feed unavailable' : summary?.unavailable ? 'Showing the last saved feed' : summary?.partial ? 'Saved feed · partial coverage' : summary ? 'From the saved feed' : 'Checking the saved feed…'}</small></span>
    {summary?.checkedAt && <span className="sima-tender-stats"><span><b>{summary.open}</b><small>open</small></span><i aria-hidden style={{height: summary.open ? Math.max(12, summary.closing / summary.open * 100) + '%' : '12%'}}/><span><b>{summary.closing}</b><small>due in 7 days</small></span></span>}
  </button>;
}

export function HomeDashboard({ data, brandCount, onOpen, onJob }: {
  data: Workspace; brandCount: number;
  onOpen: (view: string, tab?: string) => void; onJob: (id: string) => void;
}) {
  const [monthIndex, setMonthIndex] = useState(5);
  const months = monthlyCashTrend(data);
  const month = months[monthIndex];
  const top = Math.max(1, ...months.flatMap(item => [item.receipts, item.expenses]));
  const waiting = data.jobs.filter(job => job.status === 'planned' && jobReadiness(data, job).state === 'awaiting_deposit');
  const stages = [
    { label: 'Quote approved', count: data.quotes.filter(quote => quote.status === 'accepted').length },
    { label: 'Job created', count: data.jobs.filter(job => job.status === 'planned' && !waiting.includes(job)).length },
    { label: 'Awaiting deposit', count: waiting.length },
    { label: 'In progress', count: data.jobs.filter(job => job.status === 'in_progress' && !job.tasks.some(task => task.stage === 'review')).length },
    { label: 'Client review', count: data.jobs.filter(job => job.status !== 'completed' && job.tasks.some(task => task.stage === 'review')).length },
    { label: 'Final handover', count: data.jobs.filter(job => job.status === 'completed').length },
  ];
  const stageMax = Math.max(1, ...stages.map(stage => stage.count));
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
  const issued = data.invoices.filter(item => item.status !== 'draft' && !item.details?.voided);
  const totals = issued.reduce((acc, item) => {
    const amounts = invoiceAmounts(item.lines, item.details);
    const paid = item.status === 'paid' ? amounts.total : amounts.paid;
    const balance = Math.max(0, amounts.total - paid);
    acc.paid += paid;
    if (item.dueDate && item.dueDate.slice(0, 10) < today) acc.overdue += balance;
    else acc.open += balance;
    return acc;
  }, { paid: 0, open: 0, overdue: 0 });
  const billed = totals.paid + totals.open + totals.overdue;
  const percentage = (amount: number) => billed ? Math.round(amount / billed * 100) : 0;
  const collected = percentage(totals.paid);
  const profile = Math.round(brandCount / 6 * 100);
  const work = waiting.slice(0, 3).map(job => ({
    name: job.title, detail: 'Deposit still outstanding', action: 'Open job', open: () => onJob(job.id),
  }));
  const reviews = data.clientProjects.filter(project => project.waiting === 'approval').length;
  const next = [
    ...work,
    ...(reviews ? [{ name: 'Client approvals', detail: reviews + ' ready to review', action: 'Review', open: () => onOpen('projects', 'Sima projects') }] : []),
    ...(totals.overdue ? [{ name: 'Overdue invoices', detail: money(totals.overdue) + ' outstanding', action: 'View invoices', open: () => onOpen('create', 'Invoices') }] : []),
  ].slice(0, 3);
  return <div className="sima-home">
    <section className="sima-home-focus">
      <div><span>NEEDS YOU TODAY</span><h3>{waiting.length ? waiting.length + (waiting.length === 1 ? ' job is' : ' jobs are') + ' waiting on a deposit' : reviews ? reviews + (reviews === 1 ? ' client approval is' : ' client approvals are') + ' waiting' : totals.overdue ? 'Follow up on overdue invoices' : 'You’re ready for the next job'}</h3>
      <p>{waiting.length ? 'Confirm a deposit before starting work.' : totals.overdue ? money(totals.overdue) + ' is overdue.' : 'Keep jobs, approvals and deadlines in view.'}</p></div>
      <button className="btn" onClick={() => onOpen('jobs')}>Open job cards</button>
    </section>
    <section className="sima-home-shortcuts" aria-label="Quick access">
      {shortcuts.map(({ id, title, description, icon: Icon, view, tab }) =>
        <CustomizableBlock className="sima-home-tile panel" key={id} id={'home.' + id} title={title} view={view} tab={tab}>
          {label => <button onClick={() => onOpen(view, tab)}><span><Icon size={19}/></span><div><b>{label}</b><small>{description}</small></div></button>}
        </CustomizableBlock>)}
    </section>
    <div className="sima-home-middle">
      <CustomizableBlock className="sima-home-pipeline sima-card-link panel" id="home.job-pipeline" title="Where every job stands" view="jobs">
        {title => <><header><div><small>JOB PIPELINE</small><h3>{title}</h3></div><button className="text-btn sima-card-destination" onClick={() => onOpen('jobs')}>All jobs</button></header>
          {stages.map(({ label, count }, index) => <div className="sima-pipeline-row" key={label}><span>{label}</span><div><i data-stage={index} style={{ width: (count / stageMax * 100) + '%' }}/></div><b>{count}</b></div>)}
        </>}
      </CustomizableBlock>
      <CustomizableBlock className="sima-home-chart sima-card-link panel" id="home.cash-flow" title="Income and expenses" view="finance" tab="Overview">
        {title => <><header><div><small>MONEY IN MOTION</small><h3>{title}</h3></div><button className="text-btn sima-card-destination" onClick={() => onOpen('finance', 'Overview')}>Finance</button></header>
          <div className="sima-chart-key"><span>Receipts</span><span>Expenses</span><small>Last six months · ZAR</small></div>
          <div className="sima-chart-main">
            <div className="sima-chart-scale" aria-hidden>{[1, .75, .5, .25, 0].map(tick => <span key={tick}>{Math.round(tick * top).toLocaleString('en-ZA', { notation: 'compact' })}</span>)}</div>
            <div className="sima-chart-bars">{months.map((item, index) => <button key={item.key} aria-pressed={index === monthIndex} aria-label={item.label + ': receipts ' + money(item.receipts) + ', expenses ' + money(item.expenses)} onFocus={() => setMonthIndex(index)} onClick={() => onOpen('finance', 'Overview')}><i style={{ height: item.receipts / top * 100 + '%' }}/><i style={{ height: item.expenses / top * 100 + '%' }}/><small>{item.label}</small></button>)}</div>
          </div>
          <p className="sima-chart-summary" aria-live="polite">{month.label} <b>{money(month.receipts)}</b> received · <b>{money(month.expenses)}</b> expenses</p>
        </>}
      </CustomizableBlock>
    </div>
    <div className="sima-home-bottom">
      <section className="panel sima-home-next"><header><div><small>NEXT STEPS</small><h3>Waiting on someone</h3></div></header>
        {next.length ? next.map(item => <div key={item.name}><span><b>{item.name}</b><small>{item.detail}</small></span><button className="btn" onClick={item.open}>{item.action}</button></div>) : <p>No urgent follow-ups recorded.</p>}
      </section>
      <section className="panel sima-home-receivables sima-card-link"><header><div><small>GET PAID</small><h3>Receivables</h3></div><button className="text-btn sima-card-destination" onClick={() => onOpen('create', 'Invoices')}>Invoices</button></header>
        <div className="sima-receivable-body"><div className="sima-receivable-ring" style={{ background: billed ? `conic-gradient(#60477f ${collected}%, #e0a185 0 ${Math.min(100, collected + percentage(totals.open))}%, #251a35 0)` : 'var(--surface-soft)' }}><span><b>{collected}%</b><small>collected</small></span></div>
          <dl>{[['Paid', totals.paid], ['Open', totals.open], ['Overdue', totals.overdue]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{percentage(Number(value))}%</dd></div>)}</dl></div>
      </section>
      <CustomizableBlock id="home.profile" title="Business profile" view="profile" className="sima-home-profile sima-card-link">
        {title => <><div><div className="sima-profile-ring" style={{ background: `conic-gradient(#d3fb20 ${profile}%, #ffffff30 0)` }}><b>{profile}%</b></div><span><h3>{title}</h3><small>{brandCount} of 6 details complete</small></span></div>
          <button className="btn sima-card-destination" onClick={() => onOpen('profile')}>{profile === 100 ? 'Open profile' : 'Finish profile'}</button>
        </>}
      </CustomizableBlock>
    </div>
    <HomeTenders keywords={data.tenderPreferences.keywords || defaultTenderKeywords(data)} province={data.tenderPreferences.province} onOpen={() => onOpen('growth', 'Tenders')}/>
    <section className="panel sima-home-google"><Star size={22}/><div><b>Show your Google reviews to clients</b><small>Connect your Maps or review link in Business profile.</small></div><button className="btn" onClick={() => onOpen('profile')}>Connect Google Business Profile</button></section>
  </div>;
}
