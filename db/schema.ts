import { sqliteTable,text,integer,index,uniqueIndex } from 'drizzle-orm/sqlite-core';
import {sql} from 'drizzle-orm';
export const workspaces=sqliteTable('sima_workspaces',{
 userId:text('user_id').primaryKey(),data:text('data').notNull(),
 revision:integer('revision').notNull().default(1),updatedAt:text('updated_at').notNull(),
});
export const aiRateLimits=sqliteTable('sima_ai_rate_limits',{
 userId:text('user_id').primaryKey(),windowStart:integer('window_start').notNull(),requests:integer('requests').notNull(),
});
export const workspaceAccess=sqliteTable('sima_workspace_access',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),email:text('email').notNull(),role:text('role').notNull(),createdAt:text('created_at').notNull()
});
export const invoiceShares=sqliteTable('sima_invoice_shares',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),invoiceId:text('invoice_id').notNull(),tokenHash:text('token_hash').notNull(),expiresAt:text('expires_at').notNull(),data:text('data').notNull(),revoked:integer('revoked').notNull().default(0)
});
export const hubUsers=sqliteTable('sima_hub_users',{id:text('id').primaryKey(),email:text('email').notNull(),name:text('name').notNull(),lastSeen:text('last_seen').notNull()});
export const hubAccounts=sqliteTable('sima_hub_accounts',{workspaceId:text('workspace_id').primaryKey(),state:text('state').notNull().default('active'),reason:text('reason').notNull().default(''),updatedAt:text('updated_at').notNull()});
export const hubAudit=sqliteTable('sima_hub_audit',{id:text('id').primaryKey(),actorId:text('actor_id').notNull(),action:text('action').notNull(),target:text('target').notNull(),reason:text('reason').notNull(),at:text('at').notNull()});
export const privateFiles=sqliteTable('sima_private_files',{id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),name:text('name').notNull(),mime:text('mime').notNull(),size:integer('size').notNull(),category:text('category').notNull(),createdAt:text('created_at').notNull()});
export const filePolicies=sqliteTable('sima_file_policies',{fileId:text('file_id').primaryKey(),visibility:text('visibility').notNull().default('private'),setBy:text('set_by').notNull(),updatedAt:text('updated_at').notNull()});
export const businessReviews=sqliteTable('sima_business_reviews',{workspaceId:text('workspace_id').primaryKey(),data:text('data').notNull(),updatedAt:text('updated_at').notNull()});
export const businessRecords=sqliteTable('sima_business_records',{id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),title:text('title').notNull(),body:text('body').notNull(),audience:text('audience').notNull(),author:text('author').notNull(),createdAt:text('created_at').notNull()});
export const supportGroups=sqliteTable('sima_support_groups',{id:text('id').primaryKey(),name:text('name').notNull(),type:text('type').notNull(),parentId:text('parent_id').notNull().default(''),contact:text('contact').notNull().default(''),notes:text('notes').notNull().default(''),updatedAt:text('updated_at').notNull()});
export const groupMemberships=sqliteTable('sima_group_memberships',{id:text('id').primaryKey(),groupId:text('group_id').notNull(),workspaceId:text('workspace_id').notNull(),role:text('role').notNull(),status:text('status').notNull(),joinedAt:text('joined_at').notNull()});
export const businessConnections=sqliteTable('sima_business_connections',{id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),provider:text('provider').notNull(),status:text('status').notNull(),data:text('data').notNull(),actorId:text('actor_id').notNull(),updatedAt:text('updated_at').notNull()});
export const bookingSchedules=sqliteTable('sima_booking_schedules',{workspaceId:text('workspace_id').primaryKey(),token:text('token').notNull().unique(),enabled:integer('enabled').notNull().default(0),weekdays:text('weekdays').notNull(),openTime:text('open_time').notNull(),closeTime:text('close_time').notNull(),slotMinutes:integer('slot_minutes').notNull(),noticeHours:integer('notice_hours').notNull(),maxDays:integer('max_days').notNull(),services:text('services').notNull(),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()});
export const bookings=sqliteTable('sima_bookings',{id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),startAt:text('start_at').notNull(),endAt:text('end_at').notNull(),name:text('name').notNull(),email:text('email').notNull(),phone:text('phone').notNull(),service:text('service').notNull(),notes:text('notes').notNull(),status:text('status').notNull().default('booked'),createdAt:text('created_at').notNull()},table=>[index('sima_bookings_calendar').on(table.workspaceId,table.startAt),uniqueIndex('sima_bookings_open_slot').on(table.workspaceId,table.startAt).where(sql`${table.status} = 'booked'`)]);
export const emailOutbox=sqliteTable('email_outbox',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),kind:text('kind').notNull(),to:text('to').notNull(),
 subject:text('subject').notNull(),bodyRef:text('body_ref').notNull(),status:text('status').notNull(),
 attempts:integer('attempts').notNull().default(0),nextAttemptAt:integer('next_attempt_at'),
 lastError:text('last_error').notNull().default(''),sentAt:integer('sent_at'),leaseId:text('lease_id'),
},table=>[index('email_outbox_booking').on(table.workspaceId,table.bodyRef)]);
export const leadMonitorRuns=sqliteTable('lead_monitor_runs',{
 workspaceId:text('workspace_id').primaryKey(),nextCheckAt:integer('next_check_at').notNull(),
});
export const invoiceDeliveryEvents=sqliteTable('invoice_delivery_events',{
 workspaceId:text('workspace_id').notNull(),invoiceId:text('invoice_id').notNull(),
 kind:text('kind').notNull(),occurredAt:text('occurred_at').notNull(),
},table=>[uniqueIndex('invoice_delivery_event_key').on(table.workspaceId,table.invoiceId,table.kind)]);
export const intakeProposals=sqliteTable('intake_proposals',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),sourceHash:text('source_hash').notNull(),
 sourceText:text('source_text').notNull(),status:text('status').notNull().default('review'),
 createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),
},table=>[uniqueIndex('intake_proposal_source').on(table.workspaceId,table.sourceHash),index('intake_proposal_expiry').on(table.expiresAt)]);
export const auditLog=sqliteTable('audit_log',{
 id:text('id').primaryKey(),workspaceId:text('workspace_id').notNull(),actorId:text('actor_id').notNull(),
 action:text('action').notNull(),objectRef:text('object_ref').notNull(),occurredAt:integer('occurred_at').notNull(),
},table=>[index('audit_log_workspace').on(table.workspaceId,table.occurredAt)]);
