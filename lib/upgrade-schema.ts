import { z } from 'zod';
export const complianceStatusSchema = z.enum(['not_started', 'in_progress', 'document_uploaded', 'needs_review', 'verified', 'expired', 'not_applicable']).default('not_started');
export type ComplianceStatus = z.infer<typeof complianceStatusSchema>;

export const complianceItemSchema = z.object({
    id: z.string().max(100),
    title: z.string().min(1).max(160),
    category: z.enum(['CIPC', 'Tax compliance', 'CSD', 'B-BBEE', 'Banking', 'Other', 'COIDA', 'UIF', 'POPIA']),
    fileId: z.string().max(100).default(''),
    reviewDate: z.string().max(10).default(''),
    notes: z.string().max(1000).default(''),
    status: complianceStatusSchema.optional().default('not_started'),
    owner: z.string().max(120).optional().default(''),
    dueDate: z.string().max(10).optional().default(''),
    completed: z.boolean().optional().default(false),
    requiredEvidence: z.string().max(200).optional().default('')
});
export type ComplianceItem = z.input<typeof complianceItemSchema>;
export const tenderSchema = z.object({ id: z.string().max(100), title: z.string().min(1).max(160), reference: z.string().max(160), due: z.string().max(10), notes: z.string().max(2000), selectedFiles: z.array(z.string().max(100)).max(20), checks: z.array(z.string().max(160)).max(30) });
export const signatureSchema = z.object({ id: z.string().max(100), name: z.string().min(1).max(120), title: z.string().max(160), email: z.string().max(160), phone: z.string().max(60) });
