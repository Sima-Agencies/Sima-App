// Presentation only: existing view identifiers and stored business records remain unchanged.
export const workspaceViews=['home','manage','build','finance','crm','operations','tasks','jobs','projects','brand','create','assets','website','compliance','growth','advisory','profile','connections','desk','connect','performance','notifications','automations','search'] as const;
export type WorkspaceView=typeof workspaceViews[number];
export type Area='home'|'manage'|'build'|'compliance'|'grow'|'business'|'protect';
export type Destination={view:WorkspaceView,label:string,description:string,tab?:string};
export const workspaceAreas:{id:Area,label:string,description:string,view:WorkspaceView,items:Destination[]}[]=[
 {id:'home',label:'Home',description:'What needs your attention today.',view:'home',items:[]},
 {id:'manage',label:'Manage',description:'Customers, money and work in progress.',view:'manage',items:[
  {view:'finance',label:'Finance & accounting',description:'Quotations, invoices, payments and expenses.'},
  {view:'crm',label:'Customers & sales',description:'Contacts, enquiries, deals and follow-ups.'},
  {view:'jobs',label:'Job cards',description:'Create, duplicate and track jobs.'},
  {view:'operations',label:'Team & work',description:'People, HR records, meetings and daily administration.'}]},
 {id:'build',label:'Build',description:'Make something new. Find what you have made.',view:'build',items:[
  {view:'create',label:'Create studio',description:'Make a design, business document or project.'},
  {view:'assets',tab:'All uploads',label:'Files & assets',description:'Find, upload, organise and reuse saved files.'},
  {view:'brand',label:'Brand kit & design',description:'Your identity, templates and approved creative work.'},
  {view:'website',label:'Web & domain',description:'Hosting, domains, renewals and technical support.'}]},
 {id:'compliance',label:'Compliance',description:'Keep your documents and business ready.',view:'compliance',items:[]},
 {id:'grow',label:'Tenders',description:'Funding, tenders and business support.',view:'growth',items:[
  {view:'growth',label:'Opportunities & support',description:'Find funders, incubators, markets and networks.'}]},
 {id:'business',label:'My Business',description:'Your identity, profile and connected apps.',view:'profile',items:[
  {view:'profile',label:'Business profile',description:'One source for your details, logo, cover and public profile.'}]}
];
export function isWorkspaceView(value:unknown):value is WorkspaceView{return typeof value==='string'&&(workspaceViews as readonly string[]).includes(value)}
export function areaFor(view:WorkspaceView,tab=''):Area{
 if(view==='create'&&['Invoices','Quotations','Receipts','Customers'].includes(tab))return 'manage';
 if(view==='home'||view==='performance'||view==='notifications'||view==='search')return 'home';
 if(['manage','finance','crm','operations','tasks','jobs','projects'].includes(view))return 'manage';
 if(['build','brand','create','assets','website'].includes(view))return 'build';
 if(view==='compliance')return 'compliance';
 if(['growth','advisory'].includes(view))return 'grow';
 return 'business';
}
export function viewLabel(view:WorkspaceView){return ({home:'Home',manage:'Manage',build:'Build',operations:'Work',jobs:'Job cards',growth:'Tenders',compliance:'Compliance',profile:'Business profile',connections:'Connected services',connect:'Service request',desk:'Help Desk',performance:'Financial analysis',automations:'Reminder rules',notifications:'Notifications',search:'Search',tasks:'Tasks',projects:'Projects & timeline',finance:'Finance',crm:'Sales',create:'Create',assets:'Files & assets',brand:'Brand kit & design',website:'Web & domain',advisory:'Support organisations'} satisfies Record<WorkspaceView,string>)[view]}

// The five everyday components are presentation only. Historical view URLs and
// the existing workspace schema remain intact for saved links and records.
export const homeNavigation={id:'home',label:'Home',view:'home',items:[]} as const;
export const coreNavigation=[
 {id:'finance',label:'Finance',description:'Quotes, invoices and cash flow.',view:'finance',items:[{view:'finance',tab:'Overview',label:'Overview'},{view:'finance',tab:'Customers',label:'Customers'},{view:'finance',tab:'Invoices',label:'Invoices'},{view:'finance',tab:'Quotations',label:'Quotations'},{view:'finance',tab:'Scan documents',label:'Documents & signing'},{view:'finance',tab:'Expenses & purchases',label:'Expenses'},{view:'finance',tab:'Tax filings',label:'Tax filings'}]},
 {id:'sales',label:'Sales',description:'Find leads, serve customers and take bookings.',view:'crm',items:[{view:'crm',tab:'Leads',label:'Leads & customers'},{view:'crm',tab:'Bookings',label:'Bookings'},{view:'crm',tab:'Point of sale',label:'Point of sale'}]},
 {id:'operations',label:'Work',description:'Job cards, tasks and timelines.',view:'jobs',items:[{view:'jobs',label:'Job cards'},{view:'operations',tab:'Email summaries',label:'Email reader'},{view:'operations',tab:'Daily records',label:'Daily records'}]},
 {id:'grow',label:'Tenders',description:'Tenders, compliance and business support.',view:'growth',items:[{view:'growth',tab:'Tenders',label:'Tender feed'},{view:'growth',tab:'Opportunities',label:'Support organisations'},{view:'compliance',label:'Compliance'}]},
 {id:'create',label:'Create',description:'Designs, documents and your brand.',view:'create',items:[{view:'create',tab:'Graphics',label:'Design templates'},{view:'brand',label:'Brand kit & design'},{view:'assets',label:'Files & assets'},{view:'website',label:'Web, domain & SEO'}]},
] as const;
export const primaryNavigation=[homeNavigation,...coreNavigation] as const;
export type CoreArea=typeof coreNavigation[number]['id'];
export function coreAreaFor(view:WorkspaceView,tab=''):CoreArea|null{
 if(view==='create'&&['Quotations','Invoices','Receipts'].includes(tab))return 'finance';
 if(view==='create'&&tab==='Customers')return 'sales';
 if(['create','build','brand','assets','website'].includes(view))return 'create';
 if(['finance','performance'].includes(view))return 'finance';
 if(view==='crm')return 'sales';
 if(['operations','manage','tasks','jobs','projects'].includes(view))return 'operations';
 if(['growth','advisory','compliance'].includes(view))return 'grow';
 return null;
}


export function normalizeWorkspaceDestination(view:WorkspaceView,tab?:string):{view:WorkspaceView,tab?:string}{
 if(view==='finance'&&tab==='Point of sale')return {view:'crm',tab};
 if(view==='finance'&&tab==='Products & stock')return {view:'crm',tab:'Point of sale'};
 if(view==='operations'&&tab==='Sign documents')return {view:'finance',tab:'Scan documents'};
 if(view==='operations'&&tab==='Team & HR')return {view:'jobs'};
 if(view==='crm'&&tab==='Marketing campaigns')return {view:'crm',tab:'Leads'};
 if(view==='growth'&&tab==='Saved opportunities')return {view:'growth',tab:'Tenders'};
 if(view==='finance'&&tab==='Bank review')return {view,tab:'Banking'};
 if(view==='performance')return {view:'finance',tab:'Overview'};
 if(view==='automations')return {view:'notifications'};
 if(view==='connections')return {view:'profile'};
 if(view==='create'&&['Invoices','Quotations','Receipts'].includes(tab||''))return {view:'finance',tab:tab==='Receipts'?'Invoices':tab};
 if(view==='create'&&tab==='Customers')return {view:'crm',tab:'Customers'};
 if(view==='crm'&&['Pipeline','Leads Notifier','Sales insights'].includes(tab||''))return {view:'crm',tab:'Leads'};
 if(view==='growth'&&tab==='Market questions')return {view,tab:'Opportunities'};
 if(view==='advisory')return {view:'growth',tab:'Opportunities'};
 if(view==='growth'&&tab==='Tender Notifier')return {view,tab:'Tenders'};
 return {view,tab};
}
