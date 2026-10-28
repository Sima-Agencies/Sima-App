import {z} from 'zod';
export const groupSchema=z.object({name:z.string().trim().min(2).max(160),type:z.enum(['Client group','Incubator','ESD corporate','Development agency','Programme']),parentId:z.string().max(120).default(''),contact:z.string().max(160).default(''),notes:z.string().max(2000).default('')});
export type SupportGroup={id:string,name:string,type:string,parentId:string,contact:string,notes:string,updatedAt:string};
export type Membership={id:string,groupId:string,workspaceId:string,role:string,status:string,joinedAt:string};
export function wouldCycle(groups:{id:string,parentId:string}[],id:string,parentId:string){let p=parentId;const seen=new Set([id]);while(p){if(seen.has(p))return true;seen.add(p);p=groups.find(g=>g.id===p)?.parentId||'';}return false;}
