import { sqliteTable,text,integer } from 'drizzle-orm/sqlite-core';
export const workspaces=sqliteTable('sima_workspaces',{
 userId:text('user_id').primaryKey(),data:text('data').notNull(),
 revision:integer('revision').notNull().default(1),updatedAt:text('updated_at').notNull(),
});
export const aiRateLimits=sqliteTable('sima_ai_rate_limits',{
 userId:text('user_id').primaryKey(),windowStart:integer('window_start').notNull(),requests:integer('requests').notNull(),
});
