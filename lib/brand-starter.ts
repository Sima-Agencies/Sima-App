import type {Workspace} from './workspace.ts';
import {invoiceDetailsSchema} from './business-suite.ts';

export function generateBrandStarter(data:Workspace,at=new Date().toISOString()):Workspace{
 const brand=data.brand;
 if(!brand.business.trim())throw Error('Save your business name in the Brand kit first.');
 const contact=[brand.email,brand.phone,brand.website].filter(Boolean).join(' · ').slice(0,6000);
 const about=(brand.about||`Introducing ${brand.business}.`).slice(0,400);
 const offerings=data.products.filter(item=>item.active&&item.kind==='service'&&!item.customerIds?.length).slice(0,6).map(item=>item.name).join(' · ');
 const offer=(data.businessDetails?.services||offerings||brand.industry||brand.tagline||about).slice(0,400);
 const base={...brand};const {logo:_logo,...snapshot}=base;void _logo;
 const drafts:Array<{id:string;kind:Workspace['creations'][number]['kind'];title:string;fields:Record<string,string>}>=[
  {id:'brand-starter-card',kind:'card' as const,title:'Business card',fields:{headline:brand.business,body:brand.tagline,cta:contact}},
  {id:'brand-starter-social',kind:'social' as const,title:'Social introduction',fields:{headline:brand.business,body:about,cta:contact}},
  {id:'brand-starter-flyer',kind:'flyer' as const,title:'Services flyer',fields:{headline:brand.business,body:offer,cta:contact}},
  {id:'brand-starter-poster',kind:'poster' as const,title:'Business poster',fields:{headline:brand.business,body:brand.tagline||offer,cta:contact}},
  {id:'brand-starter-profile',kind:'profile' as const,title:'Company profile',fields:{headline:brand.business,subtitle:brand.industry,summary:brand.about,services:data.businessDetails?.services||offerings,contact}}
 ];
 const ids=new Set(drafts.map(item=>item.id));
 const existing=data.creations.filter(item=>!ids.has(item.id));
 if(existing.length+drafts.length>100)throw Error('Your creation library is full. Remove an old creation before generating the starter set.');
 return {...data,creations:[...existing,...drafts.map(draft=>({...draft,brand:snapshot,logo:'current',createdAt:at}))],invoiceTemplate:data.invoiceTemplate||invoiceDetailsSchema.parse({colour:brand.primary,font:brand.font})};
}
