// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import {sqliteTable,text,integer,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const profiles=sqliteTable('public_profiles',{id:text('id').primaryKey(),slug:text('slug').notNull(),data:text('data').notNull(),published:integer('published').notNull().default(1),updatedAt:text('updated_at').notNull()},t=>[uniqueIndex('public_slug_unique').on(t.slug)]);
export const reviews=sqliteTable('public_reviews',{id:text('id').primaryKey(),profileId:text('profile_id').notNull(),userId:text('user_id').notNull(),name:text('name').notNull(),rating:integer('rating').notNull(),body:text('body').notNull(),status:text('status').notNull().default('visible'),reason:text('reason').notNull().default(''),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()},t=>[uniqueIndex('review_per_account').on(t.profileId,t.userId)]);
export const reports=sqliteTable('review_reports',{id:text('id').primaryKey(),reviewId:text('review_id').notNull(),userId:text('user_id').notNull(),reason:text('reason').notNull(),at:text('at').notNull()},t=>[uniqueIndex('report_per_account').on(t.reviewId,t.userId)]);
export const reviewQuota=sqliteTable('review_quota',{userId:text('user_id').primaryKey(),window:integer('window').notNull(),count:integer('count').notNull()});
