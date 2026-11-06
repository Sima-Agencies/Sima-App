'use client';
const features:Record<string,{image:string,alt:string,label:string,title:string,body:string}>={
 create:{image:'creative-work.jpg',alt:'Creative work and design planning',label:'MAKE IT YOURS',title:'Your brand, put to work.',body:'Start with your saved identity. Turn an idea into a flyer, business card or business document.'},
 operations:{image:'business-team.jpg',alt:'A team reviewing a shared plan',label:'WORK BETTER, TOGETHER',title:'A plan everyone can follow.',body:'Connect your team, tasks and timelines, then keep the next step clear.'},
 growth:{image:'business-team.jpg',alt:'Business owners discussing opportunities',label:'CONNECTIONS THAT MATTER',title:'Your next chapter starts with a conversation.',body:'Explore organisations, save opportunities and prepare your application documents.'},
 finance:{image:'business-workspace.jpg',alt:'Business records and financial planning at a laptop',label:'THE BUSINESS BEHIND THE NUMBERS',title:'Know what’s coming. See what’s moving.',body:'Keep quotations, invoices, recorded payments and your financial activity together.'}
};
export function FeaturePhoto({view}:{view:string}){const f=features[view];if(!f)return null;return <section className="feature-photo-section panel"><img src={'/assets/'+f.image} alt={f.alt} loading="lazy"/><div><span className="eyebrow">{f.label}</span><h2>{f.title}</h2><p>{f.body}</p></div></section>}
