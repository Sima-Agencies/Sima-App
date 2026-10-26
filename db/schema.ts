import { sqliteTable,text,integer } from 'drizzle-orm/sqlite-core';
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
