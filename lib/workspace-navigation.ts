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
  {view:'projects',tab:'Business tasks',label:'Projects & timeline',description:'Your business projects, milestones and Gantt charts.'},
  {view:'jobs',label:'Job cards',description:'Create, duplicate and track jobs.'},
  {view:'tasks',label:'Tasks',description:'Assignments, priorities and deadlines across projects.'},
  {view:'operations',label:'Team & operations',description:'People, HR records, meetings and daily administration.'}]},
 {id:'build',label:'Build',description:'Make something new. Find what you have made.',view:'build',items:[
  {view:'create',label:'Create studio',description:'Make a design, business document or project.'},
  {view:'assets',tab:'All uploads',label:'Files & assets',description:'Find, upload, organise and reuse saved files.'},
  {view:'brand',label:'Brand kit & design',description:'Your identity, templates and approved creative work.'},
  {view:'website',label:'Web & domain',description:'Hosting, domains, renewals and technical support.'}]},
 {id:'compliance',label:'Compliance',description:'Keep your documents and business ready.',view:'compliance',items:[]},
 {id:'grow',label:'Grow',description:'Funding, tenders and business support.',view:'growth',items:[
  {view:'growth',label:'Opportunities & support',description:'Find funders, incubators, markets and networks.'},
  {view:'advisory',label:'Business advisory',description:'Review your foundations and plan your next steps.'}]},
 {id:'business',label:'My Business',description:'Your identity, profile and connected apps.',view:'profile',items:[
  {view:'profile',label:'Business identity & profile',description:'One source for your details, logo, cover and public profile.'},
  {view:'connections',label:'Connected apps & imports',description:'Provider access, connection requests and data imports.'},
  {view:'automations',label:'Automatic reminders',description:'Review internal rules and their recorded actions.'}]}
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
export function viewLabel(view:WorkspaceView){return ({home:'Home',manage:'Manage',build:'Build',operations:'Team & operations',jobs:'Job cards',growth:'Opportunities & support',compliance:'Compliance & readiness',profile:'Business identity & profile',connections:'Connected apps & imports',connect:'Service request',desk:'Help Desk',performance:'Analysis & performance',automations:'Automatic reminders',notifications:'Notifications',search:'Search',tasks:'Tasks',projects:'Projects & timeline',finance:'Finance & accounting',crm:'Customers & sales',create:'Create studio',assets:'Files & assets',brand:'Brand kit & design',website:'Web & domain',advisory:'Business advisory'} satisfies Record<WorkspaceView,string>)[view]}

// The five everyday components are presentation only. Historical view URLs and
// the existing workspace schema remain intact for saved links and records.
export const coreNavigation=[
 {id:'create',label:'Create',description:'Designs, documents and your brand.',view:'create',items:[{view:'create',tab:'Graphics',label:'Design templates'},{view:'brand',label:'Brand kit & design'},{view:'assets',label:'Files & assets'},{view:'website',label:'Web, domain & SEO'}]},
 {id:'finance',label:'Finance',description:'Quotes, invoices and cash flow.',view:'finance',items:[{view:'finance',tab:'Scan documents',label:'Scan documents'},{view:'create',tab:'Quotations',label:'Quotations'},{view:'create',tab:'Invoices',label:'Invoices'},{view:'create',tab:'Receipts',label:'Receipts'},{view:'finance',tab:'Products & stock',label:'Products & stock'},{view:'finance',tab:'Banking',label:'Banking'},{view:'finance',tab:'Tax filings',label:'Tax filings'},{view:'performance',label:'Financial performance'}]},
 {id:'sales',label:'Sales',description:'Point of sale, customers and follow-ups.',view:'crm',items:[{view:'crm',tab:'Point of sale',label:'Point of sale'},{view:'crm',tab:'Pipeline',label:'CRM & pipeline'},{view:'crm',tab:'Leads Notifier',label:'Leads Notifier'},{view:'crm',tab:'Sales insights',label:'Sales insights'},{view:'crm',tab:'Marketing campaigns',label:'Marketing campaigns'},{view:'create',tab:'Customers',label:'Customer records'},{view:'profile',label:'Shareable business profile'}]},
 {id:'operations',label:'Work',description:'Projects, tasks, people and readiness.',view:'operations',items:[{view:'jobs',label:'Create & manage job cards'},{view:'tasks',label:'My tasks'},{view:'projects',label:'Projects & timeline'},{view:'operations',tab:'Sign documents',label:'Sign documents'},{view:'operations',tab:'Email summaries',label:'Email summaries'},{view:'compliance',label:'Compliance & readiness'},{view:'connections',label:'Integrations'},{view:'automations',label:'Automatic reminders'}]},
 {id:'grow',label:'Tenders',description:'Tenders, opportunities, partners and support.',view:'growth',items:[{view:'growth',tab:'Tenders',label:'Tender feed'},{view:'growth',tab:'Opportunities',label:'Support organisations'},{view:'growth',tab:'Market questions',label:'Market questions'},{view:'advisory',label:'Business advisory'}]},
] as const;
export type CoreArea=typeof coreNavigation[number]['id'];
export function coreAreaFor(view:WorkspaceView,tab=''):CoreArea|null{
 if(view==='create'&&['Quotations','Invoices','Receipts'].includes(tab))return 'finance';
 if(view==='create'&&tab==='Customers')return 'sales';
 if(['create','build','brand','assets','website'].includes(view))return 'create';
 if(['finance','performance'].includes(view))return 'finance';
 if(['crm','profile'].includes(view))return 'sales';
 if(['operations','manage','tasks','jobs','projects','compliance','connections','automations'].includes(view))return 'operations';
 if(['growth','advisory'].includes(view))return 'grow';
 return null;
}


export function normalizeWorkspaceDestination(view:WorkspaceView,tab?:string):{view:WorkspaceView,tab?:string}{
 if(view==='finance'&&tab==='Point of sale')return {view:'crm',tab};
 if(view==='finance'&&tab==='Bank review')return {view,tab:'Banking'};
 if(view==='growth'&&tab==='Tender Notifier')return {view,tab:'Tenders'};
 return {view,tab};
}
