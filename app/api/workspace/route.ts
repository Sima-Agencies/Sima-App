import { z } from 'zod';
import { getChatGPTUser } from '../../chatgpt-auth';
import { isSameOrigin, readBoundedJson } from '../../../lib/request-security';
import { workspaceSchema } from '../../../lib/workspace';
import { WorkspaceServiceError, workspaceService } from '../../../lib/workspace/workspace-service';
import { WorkspaceTooLargeError, compactWorkspace } from '../../../lib/workspace-storage';
import {sendWorkspacePush} from '../../../lib/browser-push';

export const dynamic = 'force-dynamic';
// Browsers expand shared images again through workspaceSchema, so send each image once.
const compactSnapshot = <T extends object>(snapshot: T): T => ('data' in snapshot ? { ...snapshot, data: compactWorkspace(snapshot.data) } : snapshot);
const response = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return response({ error: 'Sign in to open your workspace.' }, 401);
  try {
    return response(compactSnapshot(await workspaceService.load(request, user)));
  } catch (error) {
    return handleError(error, 'Workspace read failed', 'Your workspace could not be loaded. Please try again.');
  }
}

export async function PUT(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return response({ error: 'Sign in before saving.' }, 401);
  if (!isSameOrigin(request)) return response({ error: 'This request must come from your Sima workspace.' }, 403);
  try {
    // A workspace can contain hundreds of invoices and their line items. Keep
    // the request bounded while allowing a complete business history to save.
    const raw = await readBoundedJson(request, 8_000_000);
    const parsed = z.object({ revision: z.number().int().min(0), data: workspaceSchema }).safeParse(raw);
    if (!parsed.success) return response({ error: 'Some information is invalid or too large. Please review your changes.' }, 400);
    const hasFinancialScans = !!raw && typeof raw === 'object' && 'data' in raw && !!raw.data && typeof raw.data === 'object' && 'financialScans' in raw.data;
    const providedFields = new Set(Object.keys((raw as { data: Record<string, unknown> }).data));
    const before=await workspaceService.load(request,user);
    const saved=await workspaceService.save(request, user, parsed.data.revision, parsed.data.data, hasFinancialScans, providedFields);
    const oldTasks=new Set(before.data.jobs.flatMap(job=>job.tasks.map(task=>task.id)));
    const hasNewTasks=parsed.data.data.jobs.some(job=>job.tasks.some(task=>!oldTasks.has(task.id)));
    if(!before.demo&&(hasNewTasks||parsed.data.data.tenderApplications.length>before.data.tenderApplications.length))await sendWorkspacePush(before.workspaceId).catch(()=>{});
    return response(compactSnapshot(saved));
  } catch (error) {
    return handleError(error, 'Workspace save failed', 'Your changes could not be saved. Please retry.');
  }
}

function handleError(error: unknown, logMessage: string, fallback: string) {
  if (error instanceof WorkspaceServiceError) {
    if (error.code === 'forbidden') return response({ error: 'You do not have access to this workspace.' }, 403);
    if (error.code === 'conflict') return response({ error: 'A newer workspace was saved in another tab. Export your current data before reloading to avoid losing unsaved edits.' }, 409);
    if (error.code === 'invalid') return response({ error: validationMessage(error.message) }, 400);
  }
  if (error instanceof Error && error.message === 'suspended') return response({ error: 'This workspace is temporarily suspended. Contact Sima for assistance.' }, 403);
  if (error instanceof Error && error.message === 'forbidden') return response({ error: 'You do not have access to this workspace.' }, 403);
  if (error instanceof SyntaxError || (error instanceof Error && error.message === 'invalid_json')) return response({ error: 'Invalid data format.' }, 400);
  if (error instanceof WorkspaceTooLargeError) return response({ error: 'Your workspace has reached its storage limit, so this change was not saved. Remove large images from Files & assets or designs, or contact SIMA to archive older records.' }, 413);
  if (error instanceof Error && error.message === 'payload_too_large') return response({ error: 'Workspace is too large.' }, 413);
  console.error(logMessage, error instanceof Error ? error.message : 'Unknown database error');
  return response({ error: fallback }, 503);
}

function validationMessage(code: string) {
  const messages: Record<string, string> = {
    issued_invoice_deleted: 'Issued invoices cannot be deleted. Void the document instead.',
    issued_invoice_draft: 'An issued invoice cannot return to draft.',
    issued_invoice_locked: 'Issued invoice details are locked. Duplicate it to prepare a correction.',
    voided_invoice_reactivated: 'A voided invoice cannot be reactivated.',
    payment_removed: 'Recorded payments cannot be removed or overwritten.',
    payments_exceed_total: 'Recorded payments cannot exceed the invoice total.',
    invoice_balance_remaining: 'Record the remaining payment before marking this invoice paid.',
    duplicate_invoice_number: 'Use a unique invoice number.',
    missing_sales_document_details: 'Add the customer, document title, number and item names before issuing.',
    missing_sales_signer: 'Add the signer name before issuing a document with a signature image.',
    scan_evidence_changed: 'Existing scan evidence cannot be removed or replaced.',
    scan_file_unavailable: 'Each scan must link to a private file in this business workspace.',
    scan_invoice_unavailable: 'A scan references an unavailable invoice.',
    recorded_sale_changed: 'A recorded sale cannot be removed or changed. You can confirm a pending payment.',
    signed_document_changed: 'A signed document record cannot be removed or changed.',
    duplicate_sale: 'Sales must have unique numbers and records.',
    duplicate_signature: 'Signed document records must be unique.',
    signed_file_unavailable: 'A signature must link to an original file in this business workspace.',
    sale_customer_unavailable: 'This sale refers to a customer who is no longer in this workspace.',
    duplicate_sale_item: 'Add each item only once to a sale.',
    sale_total_invalid: 'A sale item total does not match its quantity and price.',
    tax_file_unavailable: 'The tax evidence must be a private file in this business workspace.',
    filed_tax_record_changed: 'A filing recorded as submitted cannot be changed or removed.',
    duplicate_tax_filing: 'Tax filing records must have unique identifiers.',
  };
  return messages[code] || 'Some workspace information is invalid.';
}
