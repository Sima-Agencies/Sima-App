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
    const data = mergeProtectedFields(input, previous);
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
    const automated = applyInternalAutomations(data, todayInSouthAfrica(), updatedAt, () => crypto.randomUUID());
    const [saved] = await workspaceRepository.save(access.key, revision, JSON.stringify(automated), updatedAt);
    if (!saved) throw new WorkspaceServiceError('conflict');
    return { revision: saved.revision, updatedAt, data: access.demo ? automated : clientSafe(automated) };
  },
};

function mergeProtectedFields(input: Workspace, previous: Workspace): Workspace {
  const data = { ...input, clientProjects: previous.clientProjects };
  // Keep private and additive fields that older clients may not send.
  if (data.studioDesign === undefined) data.studioDesign = previous.studioDesign;
  if (data.graphicDesign === undefined) data.graphicDesign = previous.graphicDesign;
  if (data.crmDeals === undefined) data.crmDeals = previous.crmDeals;
  if (data.peopleRecords === undefined) data.peopleRecords = previous.peopleRecords;
  if (data.operatingRecords === undefined) data.operatingRecords = previous.operatingRecords;
  if (data.businessDetails === undefined) data.businessDetails = previous.businessDetails;
  if (data.automationSettings === undefined) data.automationSettings = previous.automationSettings;
  for (const job of data.jobs) for (const task of job.tasks) {
    const oldTask = previous.jobs.find(item => item.id === job.id)?.tasks.find(item => item.id === task.id);
    if (task.source === undefined && oldTask?.source) task.source = oldTask.source;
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
    const amounts = invoiceAmounts(invoice.lines, invoice.details);
    if (amounts.paid > amounts.total) throw new WorkspaceServiceError('invalid', 'payments_exceed_total');
    if (invoice.status === 'paid' && invoice.details && amounts.balance > 0) throw new WorkspaceServiceError('invalid', 'invoice_balance_remaining');
  }
  if (new Set(data.invoices.map(invoice => invoice.number)).size !== data.invoices.length) throw new WorkspaceServiceError('invalid', 'duplicate_invoice_number');
}
