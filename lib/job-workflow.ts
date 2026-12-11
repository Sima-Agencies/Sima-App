import { invoiceAmounts, invoiceDetailsSchema } from './business-suite.ts';
import type { Workspace } from './workspace.ts';
import { nextSalesNumber } from './sales-document.ts';

export type Job = Workspace['jobs'][number];
type Quote = Workspace['quotes'][number];
type Invoice = Workspace['invoices'][number];
export type DocRef = { kind: 'quote' | 'proforma' | 'invoice'; id: string };
export type JobLookup =
  | { state: 'found'; job: Job }
  | { state: 'none' }
  | { state: 'ambiguous'; candidates: Job[] };

export const defaultJobTasks = ['Confirm the brief', 'Prepare the work', 'Customer review', 'Final delivery'];
const MAX_JOBS = 500;

function quoteOf(data: Workspace, id: string): Quote | undefined { return data.quotes.find(q => q.id === id); }
function documentOf(data: Workspace, ref: DocRef): Quote | Invoice | undefined {
  return ref.kind === 'invoice' ? data.invoices.find(i => i.id === ref.id) : quoteOf(data, ref.id);
}

/**
 * Identify the job for a document using record relationships only (never titles or names):
 * explicit jobId, the job's linked documents, then the originating quote/proforma chain.
 * More than one distinct match is reported as ambiguous so a person can choose.
 */
export function findJobForDocument(data: Workspace, ref: DocRef): JobLookup {
  const found = new Map<string, Job>();
  const add = (job?: Job) => { if (job) found.set(job.id, job); };
  const doc = documentOf(data, ref);
  const explicit = doc && 'jobId' in doc && doc.jobId ? data.jobs.find(j => j.id === doc.jobId) : undefined;
  if (explicit) return { state: 'found', job: explicit };
  for (const job of data.jobs) if (job.documentIds?.includes(ref.id)) add(job);
  if (ref.kind === 'quote' || ref.kind === 'proforma') for (const job of data.jobs) if (job.quoteId === ref.id) add(job);
  if (ref.kind === 'proforma' && doc && 'sourceQuoteId' in doc && doc.sourceQuoteId) {
    for (const job of data.jobs) if (job.quoteId === doc.sourceQuoteId || job.documentIds?.includes(doc.sourceQuoteId)) add(job);
  }
  if (ref.kind === 'invoice' && doc && 'quoteId' in doc && doc.quoteId) {
    for (const job of data.jobs) if (job.quoteId === doc.quoteId || job.documentIds?.includes(doc.quoteId)) add(job);
  }
  const candidates = [...found.values()];
  return candidates.length === 0 ? { state: 'none' } : candidates.length === 1 ? { state: 'found', job: candidates[0] } : { state: 'ambiguous', candidates };
}

function linkDocument(job: Job, id: string): Job {
  const ids = job.documentIds || [];
  return ids.includes(id) ? job : { ...job, documentIds: [...ids, id] };
}
function newJob(data: Workspace, base: { quoteId: string; customerId: string; title: string; brief: string }, uid: () => string, at: string, tasks: string[]): Job {
  return {
    id: uid(), quoteId: base.quoteId, customerId: base.customerId, title: base.title, status: 'planned', createdAt: at, brief: base.brief, due: '', deliverables: [], documentIds: [],
    tasks: tasks.map((title, i) => ({ id: uid(), title, done: false, stage: 'todo' as const, priority: (i === 0 ? 'urgent' : i === 1 ? 'high' : 'medium') as Job['tasks'][number]['priority'], assignee: '', start: '', due: '' })),
  };
}

function closeLinkedDeal(data: Workspace, quote: Quote, jobId: string, uid: () => string, at: string): Workspace {
  if (!data.crmDeals?.some(deal => deal.quoteId === quote.id && (!deal.contactId || deal.contactId === quote.customerId))) return data;
  return { ...data, crmDeals: data.crmDeals.map(deal => {
    if (deal.quoteId !== quote.id || (deal.contactId && deal.contactId !== quote.customerId)) return deal;
    const alreadyWon = deal.stage === 'Won';
    return {
      ...deal,
      stage: 'Won' as const,
      projectId: jobId || deal.projectId,
      value: invoiceAmounts(quote.lines, quote.details).total,
      nextFollowUp: '',
      activities: alreadyWon || deal.activities.length >= 200 ? deal.activities : [
        ...deal.activities,
        { id: uid(), kind: 'Stage change' as const, body: `Quotation ${quote.number} accepted. Pro forma prepared; work starts after the required deposit.`, at },
      ],
    };
  }) };
}

/** Quote acceptance prepares one linked pro forma. A new job waits for its deposit. */
export function acceptQuote(data: Workspace, quoteId: string, uid: () => string = () => crypto.randomUUID(), at = new Date().toISOString()): { data: Workspace; proformaId: string; jobId: string; created: boolean } {
  const quote = quoteOf(data, quoteId);
  if (!quote) throw Error('Quote not found.');
  if (quote.documentType === 'proforma') throw Error('A pro forma cannot be accepted as a quotation.');
  if (quote.status === 'declined') throw Error('A declined quotation cannot be accepted.');
  const lookup = findJobForDocument(data, { kind: 'quote', id: quoteId });
  if (lookup.state === 'ambiguous') throw Error('More than one job matches this quote. Choose the job to link.');
  const quotes = data.quotes.map(q => q.id === quoteId ? { ...q, status: 'accepted' as const } : q);
  const existing = data.quotes.find(q => q.documentType === 'proforma' && q.sourceQuoteId === quoteId);
  if (!existing && data.quotes.length >= 500) throw Error('Document limit reached.');
  const proforma: Quote = existing || {
    ...quote, id: uid(), sourceQuoteId: quoteId, documentType: 'proforma',
    number: nextSalesNumber(data.quotes, 'PRO'), status: 'draft', createdAt: at,
    details: invoiceDetailsSchema.parse({ ...quote.details, depositPercent: quote.details?.depositPercent || 50, payments: [], events: [], issuedAt: '', voided: false }),
  };
  const next = { ...data, quotes: existing ? quotes : [...quotes, proforma] };
  return { data: closeLinkedDeal(next, quote, lookup.state === 'found' ? lookup.job.id : '', uid, at),
    proformaId: proforma.id, jobId: lookup.state === 'found' ? lookup.job.id : '', created: !existing };
}

/** A quote-derived pro forma must be sent and its recorded payments must cover the agreed deposit. */
export function proformaDepositReady(data: Workspace, proformaId: string): boolean {
  const proforma = quoteOf(data, proformaId);
  if (!proforma || proforma.documentType !== 'proforma' || proforma.status !== 'sent') return false;
  const source = proforma.sourceQuoteId ? quoteOf(data, proforma.sourceQuoteId) : undefined;
  if (proforma.sourceQuoteId && (!source || source.status !== 'accepted' || source.customerId !== proforma.customerId)) return false;
  const amounts = invoiceAmounts(proforma.lines, proforma.details);
  const percent = proforma.details?.depositPercent ?? (proforma.sourceQuoteId ? 50 : 0);
  return percent > 0 && amounts.paid + 0.004 >= Math.round(amounts.total * percent) / 100;
}

/** Apply the same idempotent quote handoffs on every workspace save. */
export function applyQuoteWorkflows(data: Workspace, previous: Workspace, uid: () => string = () => crypto.randomUUID()): Workspace {
  for (const quote of [...data.quotes]) {
    const prior = previous.quotes.find(item => item.id === quote.id);
    if (quote.documentType !== 'proforma' && quote.status === 'accepted' && prior?.status !== 'accepted') {
      data = acceptQuote(data, quote.id, uid).data;
    }
    if (quote.documentType === 'proforma' && quote.status === 'sent' && (quote.details?.depositPercent ? proformaDepositReady(data, quote.id) : !quote.sourceQuoteId && prior?.status !== 'sent')) {
      const result = documentSent(data, { kind: 'proforma', id: quote.id }, { uid });
      if (result.outcome === 'choose') throw Error('Multiple jobs match this pro forma. Link it to one job before recording the deposit.');
      data = result.data;
    }
  }
  return data;
}

export type SentResult =
  | { outcome: 'created' | 'linked' | 'unchanged'; data: Workspace; jobId: string }
  | { outcome: 'choose'; data: Workspace; candidates: Job[] };

/**
 * Call only once the app has CONFIRMED a document as sent (issued / "Mark as sent").
 * Opening a WhatsApp draft must never reach this function.
 * `chosenJobId` resolves an ambiguous match; `forceNew` creates a separate job on purpose.
 */
export function documentSent(data: Workspace, ref: DocRef, options: { chosenJobId?: string; forceNew?: boolean; uid?: () => string; at?: string } = {}): SentResult {
  const uid = options.uid || (() => crypto.randomUUID()), at = options.at || new Date().toISOString();
  const doc = documentOf(data, ref);
  if (!doc) throw Error('Document not found.');
  if (doc.status === 'draft') throw Error('Issue the document before linking it to a job.');
  if (ref.kind === 'proforma' && 'documentType' in doc && (doc.sourceQuoteId || doc.details?.depositPercent) && !proformaDepositReady(data, ref.id)) {
    throw Error('Record the required pro forma deposit before creating the job.');
  }
  const stamp = (jobId: string): Workspace => ref.kind === 'invoice'
    ? { ...data, invoices: data.invoices.map(i => i.id === ref.id ? { ...i, jobId } : i) }
    : { ...data };
  const lookup = findJobForDocument(data, ref);
  if (options.chosenJobId) {
    const job = data.jobs.find(j => j.id === options.chosenJobId);
    if (!job) throw Error('The selected job no longer exists.');
    const next = stamp(job.id);
    return { outcome: 'linked', jobId: job.id, data: { ...next, jobs: next.jobs.map(j => j.id === job.id ? linkDocument(j, ref.id) : j) } };
  }
  if (lookup.state === 'ambiguous' && !options.forceNew) return { outcome: 'choose', data, candidates: lookup.candidates };
  if (lookup.state === 'found' && !options.forceNew) {
    const already = lookup.job.documentIds?.includes(ref.id) && (ref.kind !== 'invoice' || (doc as Invoice).jobId === lookup.job.id);
    if (already) return { outcome: 'unchanged', data, jobId: lookup.job.id };
    const next = stamp(lookup.job.id);
    return { outcome: 'linked', jobId: lookup.job.id, data: { ...next, jobs: next.jobs.map(j => j.id === lookup.job.id ? linkDocument(j, ref.id) : j) } };
  }
  if (data.jobs.length >= MAX_JOBS) throw Error('Project limit reached.');
  const sourceQuoteId = ref.kind === 'proforma' && 'sourceQuoteId' in doc ? doc.sourceQuoteId || '' : '';
  const checklist = sourceQuoteId ? data.products.filter(product => product.active && !product.customerIds?.length && product.deliveryChecklist?.length && doc.lines.some(line => line.description.trim().toLowerCase() === product.name.trim().toLowerCase())).flatMap(product => product.deliveryChecklist || []).slice(0, 50) : [];
  const job = linkDocument(newJob(data, { quoteId: sourceQuoteId || (ref.kind === 'invoice' ? '' : ref.id), customerId: doc.customerId, title: doc.title, brief: doc.notes }, uid, at, checklist.length ? checklist : defaultJobTasks), ref.id);
  if (sourceQuoteId) job.documentIds = [sourceQuoteId, ...job.documentIds!];
  if (ref.kind === 'proforma' && doc.details?.depositPercent) job.deposit = { required: true, percent: doc.details.depositPercent, confirmedAt: at, confirmedBy: 'Recorded pro forma payment', method: 'payment' };
  const next = stamp(job.id);
  const created = { ...next, jobs: [...next.jobs, job] };
  const source = sourceQuoteId ? quoteOf(data, sourceQuoteId) : undefined;
  return { outcome: 'created', jobId: job.id, data: source ? closeLinkedDeal(created, source, job.id, uid, at) : created };
}

/** Proforma -> final invoice keeps the proforma's job. The new invoice records the proforma as its quoteId. */
export function convertProformaToInvoice(data: Workspace, proformaId: string, invoice: Invoice): Workspace {
  const lookup = findJobForDocument(data, { kind: 'proforma', id: proformaId });
  const existing = data.invoices.find(i => i.quoteId === proformaId);
  if (existing) return data; // retries never create a second invoice
  const jobId = lookup.state === 'found' ? lookup.job.id : '';
  return { ...data, invoices: [...data.invoices, { ...invoice, quoteId: proformaId, jobId }],
    jobs: jobId ? data.jobs.map(j => j.id === jobId ? linkDocument(j, invoice.id) : j) : data.jobs };
}

export type Readiness = 'ready' | 'awaiting_deposit';
function documentTotals(data: Workspace, job: Job) {
  const docs: (Quote | Invoice)[] = [];
  for (const id of job.documentIds || []) { const q = quoteOf(data, id), i = data.invoices.find(x => x.id === id); if (i) docs.push(i); else if (q) docs.push(q); }
  const invoices = docs.filter((d): d is Invoice => 'dueDate' in d && !d.details?.voided);
  const quote = docs.find(d => !('dueDate' in d)) as Quote | undefined;
  const base = invoices[0] || quote;
  return { invoices, total: base ? invoiceAmounts(base.lines, base.details).total : 0, paid: invoices.reduce((n, i) => n + invoiceAmounts(i.lines, i.details).paid, 0) };
}
/** Deposit-required jobs stay "Awaiting deposit" until payments recorded through the existing invoice payment workflow cover it, or an authorised user records it. */
export function jobReadiness(data: Workspace, job: Job): { state: Readiness; due: number; paid: number; reason: string } {
  const deposit = job.deposit;
  if (!deposit?.required) return { state: 'ready', due: 0, paid: 0, reason: '' };
  if (deposit.confirmedAt) return { state: 'ready', due: 0, paid: 0, reason: deposit.method === 'manual' ? 'Deposit recorded by ' + deposit.confirmedBy : 'Deposit confirmed' };
  const { total, paid } = documentTotals(data, job);
  const due = Math.round(total * deposit.percent) / 100;
  if (due > 0 && paid + 0.004 >= due) return { state: 'ready', due, paid, reason: 'Deposit covered by recorded payments' };
  return { state: 'awaiting_deposit', due, paid, reason: 'Awaiting deposit' };
}
export function setDepositRequired(data: Workspace, jobId: string, percent: number): Workspace {
  if (!Number.isFinite(percent) || percent <= 0 || percent > 100) throw Error('Enter a deposit percentage between 1 and 100.');
  return { ...data, jobs: data.jobs.map(j => j.id === jobId ? { ...j, deposit: { required: true, percent, confirmedAt: '', confirmedBy: '', method: '' as const } } : j) };
}
/** Manual confirmation is restricted to owners and editors. Viewers and Sima collaborators cannot waive a client's deposit. */
export function recordDepositManually(data: Workspace, jobId: string, actor: { name: string; role: string }, at = new Date().toISOString()): Workspace {
  if (!['owner', 'editor'].includes(actor.role)) throw Error('Only the business owner or an editor can record a deposit.');
  const job = data.jobs.find(j => j.id === jobId);
  if (!job?.deposit?.required) throw Error('This job does not require a deposit.');
  return { ...data, jobs: data.jobs.map(j => j.id === jobId ? { ...j, deposit: { ...j.deposit!, confirmedAt: at, confirmedBy: actor.name, method: 'manual' as const } } : j) };
}
/** Work cannot move to in-progress while a required deposit is outstanding. */
export function startWork(data: Workspace, jobId: string): Workspace {
  const job = data.jobs.find(j => j.id === jobId);
  if (!job) throw Error('Job not found.');
  if (jobReadiness(data, job).state === 'awaiting_deposit') throw Error('Awaiting deposit. Confirm the deposit before starting work.');
  return { ...data, jobs: data.jobs.map(j => j.id === jobId ? { ...j, status: j.status === 'completed' ? j.status : 'in_progress' as const } : j) };
}

export function duplicateJob(job: Job, uid: () => string = () => crypto.randomUUID(), at = new Date().toISOString()): Job {
  const taskIds = new Map(job.tasks.map(task => [task.id, uid()]));
  return {
    id: uid(), title: (job.title.slice(0, 193) + ' (copy)'), quoteId: '', customerId: job.customerId,
    createdAt: at, status: 'planned', brief: job.brief, scope: job.scope, owner: job.owner, teamIds: job.teamIds,
    due: '', deliverables: [], templateId: job.templateId,
    checklist: job.checklist?.map(item => ({ ...item, id: uid(), done: false })),
    tasks: job.tasks.map(task => ({
      id: taskIds.get(task.id)!, title: task.title, assignee: task.assignee, priority: task.priority,
      start: '', due: '', done: false, stage: 'todo',
      parentTaskId: task.parentTaskId ? taskIds.get(task.parentTaskId) : undefined,
      dependsOnTaskIds: task.dependsOnTaskIds?.flatMap(id => taskIds.get(id) || []),
    })),
  };
}
