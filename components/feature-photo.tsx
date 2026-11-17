'use client';
import {BriefcaseBusiness,FileText,Palette,Users,ShieldCheck,Globe2,FolderOpen,Compass} from 'lucide-react';
const icons:Record<string,typeof Users>={create:Palette,operations:BriefcaseBusiness,growth:Compass,finance:FileText,crm:Users,compliance:ShieldCheck,website:Globe2,assets:FolderOpen};
const features:Record<string,{image:string,alt:string,label:string,title:string,body:string}>={
 create:{image:'creative-work.jpg',alt:'Creative work and design planning',label:'MAKE IT YOURS',title:'Your brand, put to work.',body:'Start with your saved identity. Turn an idea into a flyer, business card or business document.'},
 operations:{image:'business-team.jpg',alt:'A team reviewing a shared plan',label:'WORK BETTER, TOGETHER',title:'A plan everyone can follow.',body:'Connect your team, tasks and timelines, then keep the next step clear.'},
 growth:{image:'business-team.jpg',alt:'Business owners discussing opportunities',label:'CONNECTIONS THAT MATTER',title:'Your next chapter starts with a conversation.',body:'Explore organisations, save opportunities and prepare your application documents.'},
 finance:{image:'business-workspace.jpg',alt:'Business records and financial planning at a laptop',label:'THE BUSINESS BEHIND THE NUMBERS',title:'Know what’s coming. See what’s moving.',body:'Keep quotations, invoices, recorded payments and your financial activity together.'},
 crm:{image:'business-team.jpg',alt:'People discussing a customer opportunity',label:'RELATIONSHIPS THAT GROW',title:'Keep the conversation moving.',body:'Bring every enquiry, customer and follow-up into one shared customer journey.'},
 compliance:{image:'business-workspace.jpg',alt:'Business documents being reviewed',label:'READY WHEN IT MATTERS',title:'Know what evidence you have.',body:'Organise records, see what needs review and prepare for the next opportunity.'},
 website:{image:'digital-support.jpg',alt:'Digital work and website support',label:'YOUR DIGITAL FRONT DOOR',title:'Be easy to find and reach.',body:'Keep your domain, search presence and support requests in one place.'},
 assets:{image:'creative-work.jpg',alt:'Creative materials and business assets',label:'YOUR BUSINESS LIBRARY',title:'Find it. Reuse it. Share it.',body:'Keep approved brand files and business documents together.'}
};
export function FeaturePhoto({view}:{view:string}){const f=features[view];if(!f)return null;const Icon=icons[view]||BriefcaseBusiness;return <section className="feature-photo-section panel"><img src={'/assets/'+f.image} alt={f.alt} loading="lazy"/><div><span className="feature-icon"><Icon size={20}/></span><span className="eyebrow">{f.label}</span><h2>{f.title}</h2><p>{f.body}</p></div></section>}
