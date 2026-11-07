import {z} from 'zod';
import {emptyWorkspace,workspaceSchema} from './workspace.ts';
export const intakeSchema=z.object({id:z.string().uuid(),business:z.string().trim().min(2).max(120),contact:z.string().trim().min(1).max(120),email:z.string().email().max(160).transform(v=>v.toLowerCase()),phone:z.string().max(50).default(''),service:z.enum(['Logo & identity','Domain & hosting','Website','Design & print','Marketing','Advisory','Other']),brief:z.string().max(2000).default('')});
export function intakeWorkspace(input:z.infer<typeof intakeSchema>,at:string){
 const data=emptyWorkspace();data.brand={...data.brand,business:input.business,email:input.email,phone:input.phone};
 data.members=[{id:'contact-'+input.id,name:input.contact,email:input.email,role:'Client contact'}];
 data.clientProjects=[{id:'service-'+input.id,title:input.service+' · '+input.business,brief:input.brief,lead:'SIMA',due:'',nextUpdate:'',waiting:'sima',team:[],milestones:[],messages:[{id:'welcome-'+input.id,author:'SIMA',body:'Your service workspace is ready. Project updates, review links and approved deliverables will be shared here.',at,internal:false}],proofs:[],changes:[],charges:[]}];
 return workspaceSchema.parse(data);
}
