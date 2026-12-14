import {z} from 'zod';

export const cashPlanningSchema=z.object({
 opening:z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),amount:z.number().finite().min(-1e12).max(1e12)}).optional(),
 recurring:z.array(z.object({
  id:z.string().max(100),
  name:z.string().trim().min(1).max(100),
  kind:z.enum(['expense','salary']),
  amount:z.number().positive().max(1e12),
  day:z.number().int().min(1).max(31),
 })).max(40).default([]),
});
export type CashPlanning=z.infer<typeof cashPlanningSchema>;
export type CashDelay=0|7|14;
