import { z } from 'zod';
const text=(n=200)=>z.string().max(n);
const web=z.union([z.literal(''),z.string().url().max(1000).refine(v=>/^https?:\/\//.test(v))]);
// Only Google-owned HTTPS links can appear under Google-labelled actions.
const googleLink=web.refine(value=>{
 if(!value)return true;
 const url=new URL(value);
 const host=url.hostname.toLowerCase();
 return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&(
   host==='g.page'||host==='maps.app.goo.gl'||host==='share.google'||
   host==='google.com'||host==='www.google.com'||host==='maps.google.com'||
   host==='search.google.com'||host==='business.google.com'
 );
}, 'Use a Google Business Profile, Maps or review link.');
const image=z.union([z.literal(''),z.literal('/assets/luleka-farming.png'),z.string().max(350000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)]);
export const publicProfileSchema=z.object({
 slug:z.string().min(3).max(70).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),name:text(120).min(1),tagline:text(200),bio:text(4000),industry:text(120),location:text(200),email:text(160),phone:text(60),website:web,logo:image,cover:image,googleProfileUrl:googleLink.optional(),googleReviewUrl:googleLink.optional(),
 primary:z.string().regex(/^#[a-fA-F0-9]{6}$/),accent:z.string().regex(/^#[a-fA-F0-9]{6}$/),font:z.enum(['sans','serif']),showBrandKit:z.boolean(),showContacts:z.boolean(),demo:z.boolean().default(false),
 services:z.array(z.object({title:text(120),description:text(500)})).max(12),
 work:z.array(z.object({title:text(120),description:text(500),image,url:web})).max(12),
 social:z.object({facebook:web,instagram:web,linkedin:web,youtube:web}),
});
export type PublicProfile=z.infer<typeof publicProfileSchema>;
export const profileDraftSchema=publicProfileSchema.partial().extend({publishedUrl:web.default(''),publishedAt:text(50).default('')});
export function demoPublicProfile():PublicProfile{return publicProfileSchema.parse({slug:'luleka-farming-demo',name:'Luleka Farming',tagline:'Growing good things, together.',bio:'A demonstration business showcasing how SMMEs can introduce their services, share their work and collect feedback with Sima Business Hub. This is a fictional example, not an operating supplier.',industry:'Agriculture',location:'South Africa · demonstration',email:'',phone:'',website:'',logo:'/assets/luleka-farming.png',cover:'',primary:'#064b2c',accent:'#e9b400',font:'sans',showBrandKit:true,showContacts:false,demo:true,services:[{title:'Fresh produce',description:'Seasonal vegetable boxes for households and local retailers.'},{title:'Poultry & eggs',description:'Example farm product offering.'},{title:'Local supply',description:'Example repeat supply arrangements for caterers and shops.'}],work:[],social:{facebook:'',instagram:'',linkedin:'',youtube:''}});}
