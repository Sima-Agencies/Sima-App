import { sqliteTable,text,integer,uniqueIndex } from 'drizzle-orm/sqlite-core';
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

export const profiles=sqliteTable('public_profiles',{id:text('id').primaryKey(),slug:text('slug').notNull(),data:text('data').notNull(),published:integer('published').notNull().default(1),updatedAt:text('updated_at').notNull()},t=>[uniqueIndex('public_slug_unique').on(t.slug)]);
export const reviews=sqliteTable('public_reviews',{id:text('id').primaryKey(),profileId:text('profile_id').notNull(),userId:text('user_id').notNull(),name:text('name').notNull(),rating:integer('rating').notNull(),body:text('body').notNull(),status:text('status').notNull().default('visible'),reason:text('reason').notNull().default(''),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()},t=>[uniqueIndex('review_per_account').on(t.profileId,t.userId)]);
export const reports=sqliteTable('review_reports',{id:text('id').primaryKey(),reviewId:text('review_id').notNull(),userId:text('user_id').notNull(),reason:text('reason').notNull(),at:text('at').notNull()},t=>[uniqueIndex('report_per_account').on(t.reviewId,t.userId)]);
export const reviewQuota=sqliteTable('review_quota',{userId:text('user_id').primaryKey(),window:integer('window').notNull(),count:integer('count').notNull()});
