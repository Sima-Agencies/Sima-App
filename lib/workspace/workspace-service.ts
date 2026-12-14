import { applyQuoteWorkflows, documentSent, findJobForDocument, jobReadiness, proformaDepositReady } from '../job-workflow';
import { isSimaAdmin } from '../admin';
import { applyInternalAutomations } from '../business-signals';
import { invoiceAmounts, invoiceDetailsSchema } from '../business-suite';
import { emptyWorkspace, workspaceSchema, type Workspace } from '../workspace';
import { lulekaDemo } from '../luleka-demo';
import type { ChatGPTUser } from '../../app/chatgpt-auth';
import { resolveWorkspace } from '../workspace-access';
import { workspaceRepository } from './workspace-repository';
import { eq } from 'drizzle-orm';
import { getDb } from '../../db';
import { privateFiles } from '../../db/schema';

export class WorkspaceServiceError extends Error {
  constructor(readonly code: 'forbidden' | 'suspended' | 'invalid' | 'conflict', message: string = code) {
    super(message);
  }
}

const todayInSouthAfrica = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' });
const clientSafe = (data: Workspace): Workspace => ({
  ...data,
  clientProjects: data.clientProjects.map(project => ({
    ...project,
    messages: project.messages.filter(message => !message.internal),
  })),
});

export const workspaceService = {
  async load(request: Request, user: ChatGPTUser) {
    const at = new Date().toISOString();
    await workspaceRepository.touchUser(user, at);
    const access = await resolveWorkspace(request, user);
    const [row] = await workspaceRepository.findById(access.key);
    let data = row ? workspaceSchema.parse(JSON.parse(row.data)) : access.demo ? lulekaDemo() : emptyWorkspace();
    if (!row && !access.demo && isSimaAdmin(user)) {
      data.brand = { ...data.brand, business: 'SIMA Digital Agencies', tagline: 'Specificity in Simplicity.', email: user.email, website: 'https://simaagencies.co.za', primary: '#644c82', accent: '#d2fa20', logo: '/assets/sima-logo.png' };
    }
    if (access.demo && row) {
      const sample = lulekaDemo();
      if (!data.publicProfile.name) data.publicProfile = sample.publicProfile;
      if (!data.compliance.length) data.compliance = sample.compliance;
    }
    if (access.role === 'sima') data = { ...emptyWorkspace(), brand: data.brand, clientProjects: data.clientProjects };
    else if (!access.demo) data = clientSafe(data);
    return { data, revision: row?.revision || 0, updatedAt: row?.updatedAt || null, role: access.role, workspaceId: access.key, demo: access.demo };
  },

  async save(request: Request, user: ChatGPTUser, revision: number, input: Workspace, hasFinancialScans = true, providedFields?: ReadonlySet<string>) {
    const access = await resolveWorkspace(request, user);
    if (!['owner', 'editor'].includes(access.role)) throw new WorkspaceServiceError('forbidden');
    const [row] = await workspaceRepository.findById(access.key);
    const previous = row ? workspaceSchema.parse(JSON.parse(row.data)) : access.demo ? lulekaDemo() : emptyWorkspace();
    let data = mergeProtectedFields(input, previous);
    if (!hasFinancialScans) data.financialScans = previous.financialScans;
    // Older clients do not know these additive collections. A missing field must not erase saved records.
    if (providedFields && !providedFields.has('bankTransactions')) data.bankTransactions = previous.bankTransactions;
    if (providedFields && !providedFields.has('products')) data.products = previous.products;
    if (providedFields && !providedFields.has('stockMovements')) data.stockMovements = previous.stockMovements;
    if (providedFields && !providedFields.has('marketQuestions')) data.marketQuestions = previous.marketQuestions;
    if (providedFields && !providedFields.has('posSales')) data.posSales = previous.posSales;
    if (providedFields && !providedFields.has('signedDocuments')) data.signedDocuments = previous.signedDocuments;
    if (providedFields && !providedFields.has('mailBriefs')) data.mailBriefs = previous.mailBriefs;
    if (providedFields && !providedFields.has('campaigns')) data.campaigns = previous.campaigns;
    if (providedFields && !providedFields.has('taxProfile')) data.taxProfile = previous.taxProfile;
    if (providedFields && !providedFields.has('taxFilings')) data.taxFilings = previous.taxFilings;
    if (providedFields && !providedFields.has('tenderPreferences')) data.tenderPreferences = previous.tenderPreferences;
    if (providedFields && !providedFields.has('tenderApplications')) data.tenderApplications = previous.tenderApplications;
    for (const prior of previous.financialScans) {
      const next = data.financialScans.find(scan => scan.id === prior.id);
      if (!next || next.fileId !== prior.fileId || next.createdAt !== prior.createdAt || next.kind !== prior.kind) {
        throw new WorkspaceServiceError('invalid', 'scan_evidence_changed');
      }
    }
    const ownedFiles = await getDb().select({ id: privateFiles.id }).from(privateFiles).where(eq(privateFiles.workspaceId, access.key));
    const fileIds = new Set(ownedFiles.map(file => file.id));
    for (const scan of data.financialScans) {
      if (!fileIds.has(scan.fileId)) throw new WorkspaceServiceError('invalid', 'scan_file_unavailable');
      if (scan.invoiceId && !data.invoices.some(invoice => invoice.id === scan.invoiceId)) throw new WorkspaceServiceError('invalid', 'scan_invoice_unavailable');
    }
    for (const filing of data.taxFilings) if (filing.evidenceFileId && !fileIds.has(filing.evidenceFileId)) throw new WorkspaceServiceError('invalid', 'tax_file_unavailable');
    for (const prior of previous.taxFilings.filter(filing => filing.status === 'filed')) {
      const next = data.taxFilings.find(filing => filing.id === prior.id);
      if (!next || JSON.stringify(next) !== JSON.stringify(prior)) throw new WorkspaceServiceError('invalid', 'filed_tax_record_changed');
    }
    if (new Set(data.taxFilings.map(filing => filing.id)).size !== data.taxFilings.length) throw new WorkspaceServiceError('invalid', 'duplicate_tax_filing');
    assertManagementRecords(data, previous, fileIds);
    assertInvoiceRules(data, previous);
    const updatedAt = new Date().toISOString();
    try {
      data = applyQuoteWorkflows(data, previous);
      for (const invoice of data.invoices) {
        const prior = previous.invoices.find(item => item.id === invoice.id);
        if (invoice.jobId && (prior?.jobId !== invoice.jobId || prior?.customerId !== invoice.customerId)) {
          const job = data.jobs.find(item => item.id === invoice.jobId);
          if (!job || (job.customerId && invoice.customerId !== job.customerId)) throw Error('Use the customer associated with the linked job.');
        }
        if (invoice.status !== 'sent' || (prior && prior.status !== 'draft')) continue;
        // Historical imports record a past issue; they are not a newly sent job handoff.
        if (invoice.details?.events.some(event => event.message.startsWith('Imported from Refrens.'))) continue;
        const ref = { kind: 'invoice' as const, id: invoice.id };
        if (data.quotes.some(item => item.id === invoice.quoteId && item.documentType !== 'proforma') && findJobForDocument(data, ref).state === 'none') continue;
        const result = documentSent(data, ref);
        if (result.outcome === 'choose') throw Error('Multiple jobs match this invoice. Select its job before marking it as sent.');
        data = result.data;
      }
      for (const job of data.jobs) {
        const prior = previous.jobs.find(item => item.id === job.id);
        if (prior?.deposit?.required && (!job.deposit?.required || job.deposit.percent !== prior.deposit.percent)) {
          if (prior.status !== 'planned' || prior.deposit.confirmedAt) throw Error('A confirmed or active deposit requirement cannot be removed.');
        }
        if (job.deposit?.confirmedAt && job.deposit.confirmedAt !== prior?.deposit?.confirmedAt) {
          if (!job.deposit.required || !Number.isFinite(Date.parse(job.deposit.confirmedAt))) throw Error('Invalid deposit confirmation.');
          job.deposit = { ...job.deposit, confirmedAt: updatedAt, confirmedBy: user.displayName.slice(0, 160), method: 'manual' };
        } else if (prior?.deposit?.confirmedAt && JSON.stringify(job.deposit) !== JSON.stringify(prior.deposit)) {
          throw Error('A recorded deposit cannot be changed.');
        }
        if (prior?.status !== job.status && job.status !== 'planned' && jobReadiness(data, job).state === 'awaiting_deposit') {
          throw Error('Confirm the deposit before starting work.');
        }
      }
    } catch (error) {
      throw new WorkspaceServiceError('invalid', error instanceof Error ? error.message : 'Unable to update job.');
    }
    const automated = applyInternalAutomations(data, todayInSouthAfrica(), updatedAt, () => crypto.randomUUID());
    const [saved] = await workspaceRepository.save(access.key, revision, automated, updatedAt);
    if (!saved) throw new WorkspaceServiceError('conflict');
    return { revision: saved.revision, updatedAt, data: access.demo ? automated : clientSafe(automated) };
  },
};

function mergeProtectedFields(input: Workspace, previous: Workspace): Workspace {
  const data = { ...input, clientProjects: previous.clientProjects };
  // Keep private and additive fields that older clients may not send.
  if (data.cashPlanning === undefined) data.cashPlanning = previous.cashPlanning;
  if (data.salesItems === undefined) data.salesItems = previous.salesItems;
  if (data.salesNotes === undefined) data.salesNotes = previous.salesNotes;
  if (data.jobTemplates === undefined) data.jobTemplates = previous.jobTemplates;
  if (data.studioDesign === undefined) data.studioDesign = previous.studioDesign;
  if (data.graphicDesign === undefined) data.graphicDesign = previous.graphicDesign;
  if (data.crmDeals === undefined) data.crmDeals = previous.crmDeals;
  if (data.peopleRecords === undefined) data.peopleRecords = previous.peopleRecords;
  if (data.operatingRecords === undefined) data.operatingRecords = previous.operatingRecords;
  if (data.businessDetails === undefined) data.businessDetails = previous.businessDetails;
  if (data.automationSettings === undefined) data.automationSettings = previous.automationSettings;
  for (const job of data.jobs) {
    job.reviews = previous.jobs.find(item => item.id === job.id)?.reviews;
    for (const task of job.tasks) {
    const oldTask = previous.jobs.find(item => item.id === job.id)?.tasks.find(item => item.id === task.id);
    if (task.source === undefined && oldTask?.source) task.source = oldTask.source;
    }
  }
  return data;
}

export function assertManagementRecords(data: Workspace, previous: Workspace, fileIds: Set<string>) {
  for (const oldSale of previous.posSales) {
    const current = data.posSales.find(sale => sale.id === oldSale.id);
    const paymentConfirmed = oldSale.paymentStatus === 'pending' && current?.paymentStatus === 'received' && !!current.paidAt && Number.isFinite(Date.parse(current.paidAt));
    const expected = paymentConfirmed ? { ...oldSale, paymentStatus: 'received', paidAt: current.paidAt } : oldSale;
    if (!current || JSON.stringify(current) !== JSON.stringify(expected)) throw new WorkspaceServiceError('invalid', 'recorded_sale_changed');
  }
  for (const oldSignature of previous.signedDocuments) {
    const current = data.signedDocuments.find(record => record.id === oldSignature.id);
    if (!current || JSON.stringify(current) !== JSON.stringify(oldSignature)) throw new WorkspaceServiceError('invalid', 'signed_document_changed');
  }
  if (new Set(data.posSales.map(sale => sale.id)).size !== data.posSales.length || new Set(data.posSales.map(sale => sale.number)).size !== data.posSales.length) throw new WorkspaceServiceError('invalid', 'duplicate_sale');
  if (new Set(data.signedDocuments.map(record => record.id)).size !== data.signedDocuments.length) throw new WorkspaceServiceError('invalid', 'duplicate_signature');
  for (const record of data.signedDocuments) if (!fileIds.has(record.fileId)) throw new WorkspaceServiceError('invalid', 'signed_file_unavailable');
  for (const sale of data.posSales) {
    if (sale.customerId && !data.contacts.some(contact => contact.id === sale.customerId)) throw new WorkspaceServiceError('invalid', 'sale_customer_unavailable');
    if (new Set(sale.items.map(item => item.productId)).size !== sale.items.length) throw new WorkspaceServiceError('invalid', 'duplicate_sale_item');
    for (const item of sale.items) if (Math.abs(item.total - Math.round(item.quantity * item.unitPrice * 100) / 100) > 0.01) throw new WorkspaceServiceError('invalid', 'sale_total_invalid');
  }
}

function assertInvoiceRules(data: Workspace, previous: Workspace) {
  for (const proforma of data.quotes.filter(quote => quote.documentType === 'proforma' && quote.sourceQuoteId)) {
    const source = data.quotes.find(quote => quote.id === proforma.sourceQuoteId && quote.documentType !== 'proforma');
    if (!source || source.customerId !== proforma.customerId || source.status !== 'accepted') throw new WorkspaceServiceError('invalid', 'proforma_source_invalid');
    if (!proforma.details?.depositPercent) throw new WorkspaceServiceError('invalid', 'proforma_deposit_required');
    const amounts = invoiceAmounts(proforma.lines, proforma.details);
    if (amounts.paid > amounts.total) throw new WorkspaceServiceError('invalid', 'proforma_payments_exceed_total');
    const prior = previous.quotes.find(quote => quote.id === proforma.id);
    if (prior?.status === 'sent') {
      if (proforma.status !== 'sent') throw new WorkspaceServiceError('invalid', 'issued_proforma_locked');
      const core = (quote: typeof proforma) => JSON.stringify({ number: quote.number, lines: quote.lines, brand: quote.brand, customer: quote.customerSnapshot, customerId: quote.customerId, sourceQuoteId: quote.sourceQuoteId, notes: quote.notes, design: { ...invoiceDetailsSchema.parse(quote.details || { colour: quote.brand.primary }), payments: [], events: [], voided: false } });
      if (core(proforma) !== core(prior)) throw new WorkspaceServiceError('invalid', 'issued_proforma_locked');
      if (prior.details?.payments.some(payment => !proforma.details?.payments.some(item => JSON.stringify(item) === JSON.stringify(payment)))) throw new WorkspaceServiceError('invalid', 'proforma_payment_removed');
    }
  }
  for (const issued of previous.invoices.filter(invoice => invoice.status !== 'draft')) {
    const next = data.invoices.find(invoice => invoice.id === issued.id);
    if (!next) throw new WorkspaceServiceError('invalid', 'issued_invoice_deleted');
    if (next.status === 'draft') throw new WorkspaceServiceError('invalid', 'issued_invoice_draft');
    const core = (invoice: typeof issued) => JSON.stringify({ number: invoice.number, lines: invoice.lines, brand: invoice.brand, customer: invoice.customerSnapshot, customerId: invoice.customerId, due: invoice.dueDate, notes: invoice.notes, design: { ...invoiceDetailsSchema.parse(invoice.details || { colour: invoice.brand.primary }), payments: [], events: [], voided: false } });
    if (core(next) !== core(issued)) throw new WorkspaceServiceError('invalid', 'issued_invoice_locked');
    if (issued.details?.voided && !next.details?.voided) throw new WorkspaceServiceError('invalid', 'voided_invoice_reactivated');
    if (issued.details?.payments.some(payment => !next.details?.payments.some(item => JSON.stringify(item) === JSON.stringify(payment)))) throw new WorkspaceServiceError('invalid', 'payment_removed');
  }
  for (const invoice of data.invoices) {
    const sourceProforma = data.quotes.find(quote => quote.id === invoice.quoteId && quote.documentType === 'proforma' && quote.sourceQuoteId);
    if (sourceProforma && !previous.invoices.some(item => item.id === invoice.id)) {
      if (sourceProforma.customerId !== invoice.customerId || !proformaDepositReady(data, sourceProforma.id)) throw new WorkspaceServiceError('invalid', 'proforma_deposit_due');
      const sourcePayments = sourceProforma.details?.payments || [];
      if (sourcePayments.some(payment => !invoice.details?.payments.some(item => JSON.stringify(item) === JSON.stringify(payment)))) throw new WorkspaceServiceError('invalid', 'proforma_deposit_missing_from_invoice');
    }
    const amounts = invoiceAmounts(invoice.lines, invoice.details);
    if (amounts.paid > amounts.total) throw new WorkspaceServiceError('invalid', 'payments_exceed_total');
    if (invoice.status === 'paid' && invoice.details && amounts.balance > 0) throw new WorkspaceServiceError('invalid', 'invoice_balance_remaining');
  }
  if (new Set(data.invoices.map(invoice => invoice.number)).size !== data.invoices.length) throw new WorkspaceServiceError('invalid', 'duplicate_invoice_number');
}
