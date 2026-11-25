import {saturdayTemplate} from './saturday-template';
import {editorialCollection} from './editorial-templates';
import type {graphicFonts} from './graphic-fills';

export type GraphicLayer = {
 id:string; kind:'text'|'rectangle'|'ellipse'|'image'|'gradient'|'texture'|'triangle'|'hexagon'|'diamond'|'star'|'mockup'|'line'; label:string; x:number; y:number; width:number; height:number;
 color:string; text:string; fontSize:number; font:keyof typeof graphicFonts; weight:400|700; opacity:number; src:string; brandSlot?:'logo';
 rotation?:number; radius?:number;
 sourceType?:{src:string;text:string;font:keyof typeof graphicFonts;fontSize:number;color:string;weight:400|700};
 textSkew?:number; blendMode?:'overlay'; fadeBottom?:number;
 layerRole?:'background'|'overlay'|'texture'; maskShape?:'rectangle'|'circle'|'arch'|'angled'; imageFit?:'cover'|'contain';
 secondaryColor?:string; gradientDirection?:'across'|'down'; gradientStart?:number; gradientEnd?:number; texture?:'grain'|'grid'|'dots'|'contour'|'confetti';
};
export type GraphicDocument = {title:string; width:number; height:number; background:string; transparentBackground?:boolean; layers:GraphicLayer[]};
export const graphicCategories = [
 'Social media','Business cards','Banners','Company profiles','Presentations','Email signatures','Flyers & posters','Logos','Certificates',
] as const;
export type GraphicCategory = typeof graphicCategories[number];
export type GraphicTemplate = {id:string; name:string; category:GraphicCategory; format:string; tags:string; guidance:string; design:GraphicDocument};
export const graphicFormats = [
 ['Instagram portrait',1080,1350],['Square post',1080,1080],['Story or status',1080,1920],
 ['Poster / A4',2480,3508],['Certificate / A4 landscape',3508,2480],['Presentation / 16:9',1920,1080],
 ['Business card',1050,600],['Web banner',1600,600],['Event banner',1920,720],['Company profile / A4',2480,3508],
 ['Email signature',960,360],['Logo / square',1080,1080],['Flyer / A5',1748,2480],
] as const;
const layer = (kind:GraphicLayer['kind'],label:string,x:number,y:number,width:number,height:number,color:string,more:Partial<GraphicLayer>={}):GraphicLayer=>
 ({id:label.toLowerCase().replaceAll(' ','-'),kind,label,x,y,width,height,color,text:'',fontSize:6,font:'sans',weight:400,opacity:100,src:'',...more});
const t=(label:string,text:string,x:number,y:number,width:number,fontSize:number,color:string,font:GraphicLayer['font']='sans',weight:GraphicLayer['weight']=700)=>
 layer('text',label,x,y,width,20,color,{text,fontSize,font,weight});
const r=(label:string,x:number,y:number,width:number,height:number,color:string)=>layer('rectangle',label,x,y,width,height,color);
const photo=(label:string,file:string,x:number,y:number,width:number,height:number)=>layer('image',label,x,y,width,height,'#ffffff',{src:'/assets/'+file});
const logo=(x:number,y:number,width:number,height:number)=>({ ...photo('Workspace logo','graphic-logo-placeholder.png',x,y,width,height),brandSlot:'logo' as const });
const o=(label:string,x:number,y:number,width:number,height:number,color:string)=>layer('ellipse',label,x,y,width,height,color);
export const graphicTemplates:GraphicTemplate[]=[

 template('market-harvest-box','Saturday harvest box','Social media','Instagram portrait','#f9f1d9','farm market produce vegetables retail food promotion preorder photo',
  'A seasonal retail offer with the price, order deadline and collection point already in place.',[
    photo('Market produce','graphic-garden.webp',0,0,100,51),r('Order panel',0,48,100,52,'#153b30'),
    t('Market name','MABONENG GROWERS',7,52,85,3.2,'#d6fa28'),t('Offer','The Saturday\nharvest box',7,63,91,8.4,'#fff9e7','display'),
    t('Price and contents','R185  ·  6 seasonal picks',7,81,87,4.2,'#d6fa28'),
    t('Pickup','Order by Friday, 16:00  /  Pick up in Maboneng',7,91,87,3,'#fff9e7','sans',400),
  ]),
 template('bread-coffee-opening','Neighbourhood bakery opening','Flyers & posters','Flyer / A5','#fbefdc','bakery food coffee small business shop opening launch flyer food photo',
  'A welcome flyer with a real opening offer, date and location.',[
    photo('Bakery photograph','graphic-bakery.webp',0,0,100,56),r('Info panel',0,54,100,46,'#fbefdc'),r('Accent',7,60,12,1,'#a13e28'),
    t('Business','CORNER LOAF BAKERY',7,63,87,3.2,'#a13e28'),t('Headline','The ovens\nare on.',7,71,86,9,'#532c23','display'),
    t('Date and offer','Sat 5 Dec  ·  08:00–13:00  ·  First coffee on us',7,87,90,3.4,'#532c23'),
    t('Location','The Corner Yard  /  Melville, Johannesburg',7,94,88,2.8,'#532c23','sans',400),
  ]),
 template('local-studio-services','Creative studio capabilities','Company profiles','Company profile / A4','#f5f3f0','agency portfolio capabilities case study brand identity website photo company profile',
  'A practical capability sheet with defined services, example scope and a contact line.',[
    r('Side banner',0,0,28,100,'#39234f'),photo('Studio work','creative-work.jpg',28,0,72,35),
    t('Studio name','FIELDWORK\nSTUDIO',5,10,20,3.6,'#e4fa65','display'),t('Headline','Brands built\nto go live.',33,40,63,7.5,'#39234f','display'),
    t('Services','Identity  /  Websites  /  Launch campaigns',33,60,62,3.2,'#39234f'),
    t('Project example','RECENT WORK\nBrand identity and a four-page website\nfor a local tour operator.',33,71,63,3.2,'#39234f','sans',400),
    t('Contact','Johannesburg · hello@fieldwork.example',33,91,63,2.8,'#39234f'),
  ]),

 {id:'introduction',category:'Social media',name:'Bold introduction',format:'Instagram portrait',tags:'social instagram people brand bio team introduction',guidance:'A strong type-led opening, graphic accents and a position for your own portrait.',
  design:{title:'Bold introduction',width:1080,height:1350,background:'#f1ece3',layers:[
   o('Portrait backing',53,37,49,48,'#dfbbff'),r('Footer panel',0,85,100,15,'#242127'),r('Title rule',9,26,19,1,'#563e73'),
   t('Eyebrow','MEET THE TEAM',9,13,80,4,'#563e73'),t('Headline','Good to\nmeet you.',9,31,83,13,'#242127','display'),
   t('Supporting text','A short introduction goes here.',10,68,42,4,'#242127','sans',400),t('Footer','YOUR BUSINESS  /  @YOURHANDLE',9,90,84,3.7,'#ffffff')
  ]}},
 {id:'event',category:'Flyers & posters',name:'Headline event',format:'Poster / A4',tags:'poster church worship community event concert flyer conference',guidance:'A full-width headline and date-led hierarchy for readable print and social promotions.',
  design:{title:'Headline event',width:2480,height:3508,background:'#171923',layers:[
   r('Side stripe',82,0,18,100,'#302b62'),o('Event marker',64,11,26,19,'#f5bb62'),r('Footer band',0,81,100,19,'#302b62'),
   t('Organisation','PRESENTED BY YOUR ORGANISATION',8,10,84,3,'#f5bb62'),t('Headline','A night\nto remember',8,29,83,11,'#ffffff','display'),
   t('Event date','DATE  /  TIME',8,65,84,5,'#f5bb62'),t('Venue','Venue and booking details',8,86,84,4,'#ffffff')
  ]}},
 {id:'offer',category:'Social media',name:'Product drop',format:'Square post',tags:'event sales offer promotion product launch retail social square',guidance:'A punchy offer block with breathing room for a product image and a short call to action.',
  design:{title:'Product drop',width:1080,height:1080,background:'#142a23',layers:[
   o('Product backing',44,21,48,48,'#bccfff'),r('Offer ribbon',7,79,86,12,'#e1fa70'),
   t('Brand','NEW COLLECTION',7,9,74,4,'#e1fa70'),t('Headline','Meet the\nnew range',7,29,57,11,'#ffffff','display'),
   t('Call to action','AVAILABLE NOW  →',11,83,73,4.8,'#142a23')
  ]}},
 {id:'certificate',category:'Certificates',name:'Recognition certificate',format:'Certificate / A4 landscape',tags:'award certificate appreciation education achievement',guidance:'A formal landscape layout with a prominent name, presentation date and signature areas.',
  design:{title:'Recognition certificate',width:3508,height:2480,background:'#f6f0e4',layers:[
   r('Frame',3,4,94,92,'#ad824f'),r('Paper',3.5,4.7,93,90.6,'#f6f0e4'),r('Upper rule',37,23,26,.5,'#ad824f'),
   t('Heading','Certificate of recognition',19,29,72,5.2,'#3d302c','serif'),
   t('Awarded to','PRESENTED TO',19,42,60,2.5,'#7f5e3e'),t('Recipient','Recipient Name',19,48,70,7,'#3d302c','serif'),
   t('Citation','For dedication and outstanding contribution.',19,67,67,3.1,'#3d302c','sans',400),
   t('Signature','SIGNATURE                         DATE',19,83,67,2.6,'#7f5e3e')
  ]}},
 {id:'slide',category:'Presentations',name:'Presentation opener',format:'Presentation / 16:9',tags:'presentation slide pitch deck team corporate talk',guidance:'A wide, restrained opening slide with strong headline hierarchy.',
  design:{title:'Presentation opener',width:1920,height:1080,background:'#22242a',layers:[
   o('Accent disc',64,17,29,49,'#bce1d8'),r('Accent rule',8,29,12,.9,'#bce1d8'),
   t('Speaker','YOUR BUSINESS  /  PRESENTATION',8,16,79,2.6,'#bce1d8'),t('Title','Clear ideas.\nBetter outcomes.',8,37,82,7.4,'#ffffff','display'),
   t('Footer','Presenter  /  Date',8,85,83,2.5,'#bce1d8')
  ]}},
 {id:'story',category:'Social media',name:'Behind the scenes',format:'Story or status',tags:'story status whatsapp social reel photo update vertical',guidance:'A tall, mobile-first layout with safe margins at the top and bottom.',
  design:{title:'Behind the scenes',width:1080,height:1920,background:'#380f2e',layers:[
   r('Image backing',9,17,82,54,'#bb526c'),o('Detail',68,62,24,13,'#ffbc8a'),
   t('Kicker','A DAY IN THE STUDIO',9,9,82,4.2,'#ffbc8a'),t('Headline','Behind\nthe scenes',9,61,83,13,'#ffffff','display'),
   t('Footer','Follow along for the next update.',9,89,81,3.7,'#ffffff','sans',400)
  ]}},
 {id:'business-card',category:'Business cards',name:'Studio business card',format:'Business card',tags:'identity business card contact networking',guidance:'A compact brand card with a clear contact area.',
  design:{title:'Studio business card',width:1050,height:600,background:'#e9e2f2',layers:[
   r('Accent panel',70,0,30,100,'#493569'),o('Accent emblem',74,27,23,39,'#dce883'),t('Name','Your Name',8,26,60,8.5,'#2f2440','display'),
   t('Role','Designer  /  Your Business',8,48,57,4,'#493569'),t('Contact','hello@example.com\nwww.example.com',8,71,58,3.5,'#2f2440','sans',400)
  ]}},
 {id:'web-banner',category:'Banners',name:'Service banner',format:'Web banner',tags:'web website banner services cover linkedin facebook landscape',guidance:'A wide banner with a short message and a strong call to action.',
  design:{title:'Service banner',width:1600,height:600,background:'#203342',layers:[
   r('Image panel',67,0,33,100,'#3c6374'),o('Accent',69,20,24,61,'#f0c373'),
   t('Eyebrow','WHAT WE DO',7,17,59,2.8,'#f0c373'),t('Headline','Made for your next step',7,33,56,6.5,'#ffffff','display'),
   t('Action','EXPLORE OUR SERVICES',7,77,57,2.9,'#f0c373')
  ]}},
 {id:'editorial',category:'Social media',name:'Editorial social',format:'Instagram portrait',tags:'social editorial elegant quote typography magazine minimal',guidance:'Generous white space and serif display type for quotes, tips and announcements.',
  design:{title:'Editorial social',width:1080,height:1350,background:'#e4eee8',layers:[
   r('Paper card',8,7,84,86,'#fff9ed'),r('Accent rule',16,24,14,.8,'#32695f'),
   t('Eyebrow','NOTES FROM THE STUDIO',16,15,69,3.3,'#32695f'),t('Headline','Good work\ntakes care.',16,34,69,11,'#24342c','serif'),
   t('Supporting line','Add a short message your audience can keep.',16,72,69,4.3,'#24342c','sans',400)
  ]}},
];

function template(id:string,name:string,category:GraphicCategory,format:typeof graphicFormats[number][0],background:string,tags:string,guidance:string,layers:GraphicLayer[]):GraphicTemplate{
 const entry=graphicFormats.find(item=>item[0]===format);
 if(!entry)throw Error('Unknown graphic template format: '+format);
 const [,width,height]=entry;
 return {id,name,category,format,tags,guidance,design:{title:name,width,height,background,layers}};
}

const companyTemplates = [
 template('business-card-line','Ledger business card','Business cards','Business card','#f2efe8','consultant networking contact identity card formal editorial',
  'A deep green strip and classic type give a small card the presence of letterhead.',[
   r('Green stripe',0,0,6,100,'#16493d'),r('Name rule',12,53,75,.7,'#a7b09a'),
   t('Practice','YOUR BUSINESS',12,13,80,3.4,'#16493d'),t('Name','Alex Morgan',12,29,78,9,'#16382f','serif'),
   t('Role','Director  /  Advisory',12,58,80,4.1,'#16493d','sans',400),
   t('Contact','hello@example.com  ·  010 000 0000',12,79,83,3.25,'#36584e','sans',400),
  ]),
 template('business-card-grid','Colour block card','Business cards','Business card','#1f2940','bold networking contact identity card studio professional',
  'Lead with a business name on one side of a split layout and keep the contact list separate.',[
   r('Bright side',0,0,43,100,'#ffd24e'),r('Accent key',9,15,12,4,'#1f2940'),r('Contact divider',50,65,39,.5,'#92a2c0'),
   t('Brand','Your\nBusiness',9,42,31,6.4,'#1f2940','display'),t('Name','Your Name',50,22,45,6.1,'#ffffff'),
   t('Role','Operations Manager',50,42,44,3.4,'#ffd24e'),t('Contact','hello@example.com\n010 000 0000',50,72,47,3.6,'#ffffff','sans',400),
  ]),
 template('event-ribbon','Spotlight event banner','Banners','Event banner','#251b37','event banner conference church worship announcement live wide',
  'Use the lilac panel for a speaker image, date or event theme.',[
   r('Lilac panel',69,0,31,100,'#aa8fda'),o('Sun',76,14,18,50,'#fcd96c'),r('Underline',7,68,55,1,'#fcd96c'),
   t('Category line','LIVE  /  YOUR ORGANISATION',7,13,57,2.7,'#fcd96c'),
   t('Name of event','Open Studio\nLive',7,25,62,7,'#ffffff','display'),
   t('Event details','24 JULY  ·  17:30  ·  ONLINE',7,80,60,2.7,'#fcd96c'),
  ]),
 template('banner-invitation','Market day banner','Banners','Event banner','#feead1','market sale community banner popup retail event web handcrafted',
  'Give a local event a warm palette and one clear time and location line.',[
   r('Top strip',0,0,100,3,'#ad3c33'),r('End block',71,3,29,97,'#ad3c33'),o('Sun logo',78,14,15,40,'#fac55f'),
   r('Rise mark',78,68,16,3,'#fac55f'),t('Kicker','MEET THE MAKERS',8,15,60,2.7,'#ad3c33'),
   t('Headline','Market day',7,34,62,8.5,'#442e2a','serif'),t('Date and venue','SATURDAY  /  09:00–15:00  /  YOUR VENUE',8,75,59,2.6,'#442e2a'),
  ]),
 template('profile-overview','Company profile one-pager','Company profiles','Company profile / A4','#f7f7f2','company profile capabilities business overview about portfolio brochure',
  'A one-page introduction for customers and stakeholders with room for a photo, services and contacts.',[
   r('Header block',0,0,100,33,'#143a44'),r('Photo panel',65,22,27,26,'#a7cbb7'),r('Lower line',8,85,84,1,'#4f806e'),
   t('Company label','BUSINESS OVERVIEW',8,6,77,3.1,'#a7cbb7'),t('Business name','Your Company',8,13,82,9,'#ffffff','display'),
   t('Company focus','The work we do for our customers',8,24,56,3.6,'#ffffff','sans',400),
   t('Our story heading','About us',8,39,50,5.5,'#143a44','serif'),t('Story text','Share who you help, what your team delivers and how you work.',8,46,50,3.6,'#26464e','sans',400),
   t('Services heading','Our services',8,62,83,5.5,'#143a44','serif'),t('Services list','01  Project delivery\n02  Customer support\n03  Consulting',8,70,78,4.1,'#26464e'),
   t('Contact line','hello@example.com  ·  www.example.com',8,89,84,3.1,'#143a44','sans',400),
  ]),
 template('profile-capabilities','Capabilities sheet','Company profiles','Company profile / A4','#fffaf2','company profile services capabilities experience statement supplier tender document',
  'A supplier-friendly page that leads with capabilities and keeps supporting credentials easy to scan.',[
   r('Side area',71,0,29,100,'#543957'),r('Accent line',8,25,52,1,'#bd7755'),r('Footer treatment',0,89,71,11,'#f2e6d6'),
   t('Company','YOUR BUSINESS',8,8,60,3.2,'#864c36'),t('Headline','How we\ncan help',8,13,58,9,'#39253b','display'),
   t('Main capability','Core capabilities',8,33,61,5.6,'#39253b','serif'),
   t('Capability description','List your core services with a short explanation of what you deliver.',8,42,54,3.7,'#523e53','sans',400),
   t('Past work heading','Relevant work',8,62,58,5.6,'#39253b','serif'),
   t('Past work details','Mention two completed projects your audience can verify.',8,71,54,3.7,'#523e53','sans',400),
   t('Credentials heading','Details',76,35,21,4.1,'#ffffff'),t('Credentials','Location\nRegistration\nAccreditations',76,44,21,3.3,'#f8dbc3','sans',400),
   t('Footer contact','hello@example.com  ·  010 000 0000',8,93,60,3,'#39253b'),
  ]),
 template('slide-approach','Pitch deck approach','Presentations','Presentation / 16:9','#eeeee5','slide deck presentation pitch strategy process approach how',
  'Show three stages or recommendations in a single slide.',[
   r('Header rule',6,24,88,1,'#b38c68'),r('First card',6,35,27,49,'#264542'),r('Second card',36,35,27,49,'#3b5c53'),r('Third card',66,35,28,49,'#4b6b5f'),
   t('Title','Our approach',6,9,86,6.7,'#213934','serif'),t('Step one','01\nDiscover',9,45,21,4.2,'#ffffff'),t('Step two','02\nDesign',39,45,20,4.2,'#ffffff'),
   t('Step three','03\nDeliver',69,45,22,4.2,'#ffffff'),t('Footer','YOUR BUSINESS  /  APPROACH',6,91,85,2.4,'#264542'),
  ]),
 template('slide-results','Results slide','Presentations','Presentation / 16:9','#292846','slide deck presentation pitch strategy metrics results data',
  'Lead with one outcome and use the side panel for context and supporting evidence.',[
   r('Lilac context panel',63,10,30,80,'#d4c9ef'),r('Bottom corner',7,83,10,2,'#f5aa7e'),
   t('Title','Results',7,12,49,5.5,'#f5aa7e','serif'),t('Metric','00%',6,27,53,19,'#ffffff','display'),
   t('Summary','Add the result you want people to remember.',7,68,52,3.1,'#ffffff','sans',400),
   t('Context heading','Context',67,24,22,4.8,'#302647'),t('Context','Add the time period, source and how you measured the result.',67,41,21,2.6,'#302647','sans',400),
  ]),
 template('signature-studio','Studio email signature','Email signatures','Email signature','#eef1fa','email signature signature contact branding name role mailing footer',
  'An email footer with a monogram, job title and readable contact details.',[
   r('Accent column',0,0,28,100,'#4a3970'),r('Contact rule',34,55,60,1,'#cbc4da'),o('Monogram circle',7,25,15,40,'#d8ede6'),
   t('Initial','S',11,34,12,9,'#3b2d58','serif'),t('Name','Your Name',34,15,62,7.2,'#302446'),
   t('Role','Your Role  /  Your Business',34,39,62,3.4,'#565179'),t('Contact','hello@example.com  ·  010 000 0000',34,66,64,3.28,'#302446','sans',400),
  ]),
 template('signature-classic','Classic email signature','Email signatures','Email signature','#fbf7ed','letterhead email signature professional contact professional serif footer',
  'A cream and navy signature with enough space to include your role and website.',[
   r('Vertical accent',4,12,.9,76,'#ac8147'),r('Bottom rule',10,79,80,.6,'#b5a898'),
   t('Name','Jordan Lee',10,15,85,8.5,'#263a53','serif'),t('Role','Founder  /  Your Company',10,46,86,4.2,'#263a53'),
   t('Contact','010 000 0000  ·  www.example.com',10,62,86,3.5,'#34465a','sans',400),
  ]),
 template('flyer-services','Services flyer','Flyers & posters','Flyer / A5','#f5ede0','promotional flyer services business smme local print a5',
  'A two-part flyer for introducing a service and giving customers one clear next step.',[
   r('Upper block',0,0,100,46,'#263d58'),r('Recommendation block',8,63,84,20,'#e5bf8a'),r('Corner accent',77,4,16,2,'#e5bf8a'),
   t('Business','YOUR BUSINESS',8,7,75,3.2,'#e5bf8a'),t('Heading','Good work,\ncloser to you.',8,17,82,10,'#ffffff','display'),
   t('Detail','Describe the service in one sentence. Include who it is for.',8,51,84,4,'#263d58','sans',400),
   t('Offer','Book an introduction',12,68,76,6.2,'#263d58','serif'),t('Contact line','010 000 0000  /  YOUR WEBSITE',8,91,82,3.2,'#263d58'),
  ]),
 template('flyer-programme','Community programme flyer','Flyers & posters','Flyer / A5','#e7f0e8','school church workshop event community programme course flyer print',
  'An inviting print and social flyer for a workshop, gathering or training programme.',[
   r('Header stripe',0,0,100,23,'#236052'),r('Date card',9,63,82,15,'#f4cf6e'),r('Footer seam',9,84,82,.7,'#236052'),
   t('Label','LEARN TOGETHER',9,9,81,4.1,'#ffffff'),t('Programme','Community\nworkshop',9,29,82,10.7,'#1e4d42','serif'),
   t('Summary','A practical session with your neighbours and local experts.',9,52,81,4.2,'#25463f','sans',400),
   t('Date and time','FRI 24 JULY  ·  14:00',13,68,73,5.2,'#263e33'),t('Venue','Your venue  /  RSVP at your website',9,89,82,3.4,'#25463f'),
  ]),
];

const logoTemplates = [
 template('logo-monogram','Rounded monogram','Logos','Logo / square','#eee6f6','monogram typography logo personal initials creative serif luxury',
  'Replace the initials and business name. Use the monogram alone for an avatar.',[
   o('Seal',18,11,64,64,'#563c68'),o('Seal ring cutout',20,13,60,60,'#eee6f6'),o('Seal field',22,15,56,56,'#563c68'),
   t('Initials','SM',32,34,43,21,'#ffffff','serif'),t('Name','STUDIO MARK',26,81,64,6.4,'#382740'),
  ]),
 template('logo-horizon','Horizon lines','Logos','Logo / square','#e6efe9','sun horizon nature outdoors solar landscape logo green minimal',
  'A simple sun and horizon mark for nature, energy or wellness businesses.',[
   o('Sun disc',34,17,32,32,'#de8e4c'),r('Sun cutout',27,41,47,11,'#e6efe9'),
   r('Top horizon',24,45,52,2.5,'#264943'),r('Middle horizon',28,52,44,2,'#264943'),r('Low horizon',34,58,32,1.8,'#264943'),
   t('Name','Horizon',25,68,65,12,'#264943','serif'),t('Tagline','YOUR BUSINESS',32,84,57,4,'#264943'),
  ]),
 template('logo-stack','Modular blocks','Logos','Logo / square','#edf1fb','construction tech digital geometric blocks data logo architecture modern',
  'An asymmetric stack of editable shapes that reads clearly at small sizes.',[
   r('Tall column',27,24,13,43,'#234181'),r('Middle column',43,16,13,51,'#6588d3'),r('Short column',59,35,13,32,'#234181'),
   r('Base line',27,71,45,1.4,'#234181'),t('Name','Modular',22,76,69,11,'#234181','display'),
  ]),
 template('logo-spark','Four-point bloom','Logos','Logo / square','#291d36','petal four point spark beauty salon floristry wellness logo floral elegant',
  'Four separate petals form a bloom you can recolour individually.',[
   o('Upper petal',44,13,12,26,'#e8b1d6'),o('Lower petal',44,50,12,26,'#e8b1d6'),
   o('Left petal',19,39,26,12,'#f2c891'),o('Right petal',55,39,26,12,'#f2c891'),o('Centre',47,42,6,6,'#ffffff'),
   t('Name','Bloom',28,81,60,12,'#ffffff','serif'),
  ]),
 template('logo-wordmark','Offset wordmark','Logos','Logo / square','#f2eee2','bold kinetic typography text wordmark fashion clothing design logo black modern sans',
  'A wordmark with an offset highlight and no separate symbol.',[
   r('Short accent',12,28,25,3,'#223848'),r('Highlight',12,45,75,19,'#edc54a'),
   t('Name','OFFSET',10,40,86,20,'#223848','display'),r('Finishing line',65,71,23,2,'#223848'),
   t('Descriptor','DESIGN STUDIO',12,73,58,4.3,'#223848'),
  ]),
 template('logo-cooperative','Linked circles','Logos','Logo / square','#f7e6dc','partnership community cooperative union circles group logo collaboration',
  'Two intersecting forms create a mark for organisations that bring people together.',[
   layer('ellipse','Left disc',20,23,39,39,'#bb4d58',{opacity:88}),
   layer('ellipse','Right disc',41,23,39,39,'#385c7a',{opacity:86}),
   o('Joint',45,38,10,10,'#f4d5a7'),t('Business name','Together',20,71,74,12,'#352a3c','serif'),
   t('Descriptor','CO-OPERATIVE',32,87,55,4,'#352a3c'),
  ]),
 template('logo-corner','Corner mark','Logos','Logo / square','#f0eee6','architecture corner frame construction property interior logo geometric minimalist',
  'Build a recognisable symbol with two contrasting corners, then set your name below.',[
   r('Outer corner vertical',24,21,6,48,'#2f4b3d'),r('Outer corner top',24,21,43,6,'#2f4b3d'),
   r('Inner corner vertical',72,33,5,38,'#bc784d'),r('Inner corner base',39,66,38,5,'#bc784d'),
   t('Initial','A',36,31,35,33,'#2f4b3d','serif'),t('Name','Atelier',29,78,65,12,'#2f4b3d','serif'),
  ]),
 template('logo-bakery','Artisan badge','Logos','Logo / square','#482b2b','food bakery cafe roast handcrafted artisan logo vintage badge',
  'A boxed mark with a small grain motif and a classic type-led business name.',[
   r('Frame',10,14,80,72,'#d89560'),r('Frame cutout',11.2,15.2,77.6,69.6,'#482b2b'),
   o('Grain one',35,23,10,15,'#d89560'),o('Grain two',46,19,8,18,'#f1c584'),o('Grain three',55,23,10,15,'#d89560'),
   t('Name','Hearth',24,46,66,13,'#fff0d8','serif'),t('Descriptor','MADE WITH CARE',26,70,65,4.8,'#f1c584'),
  ]),
 template('logo-signal','Signal beacon','Logos','Logo / square','#203759','communications technology media audio radio signal broadcast logo',
  'An ascending bar icon with a bright indicator point for a media or technology brand.',[
   r('Low signal',26,49,11,16,'#79d1b8'),r('Middle signal',41,40,11,25,'#79d1b8'),
   r('High signal',56,27,11,38,'#79d1b8'),o('Indicator',69,15,11,11,'#fbcf86'),
   t('Name','SIGNAL',22,73,70,13,'#ffffff','display'),
  ]),
 template('logo-mosaic','Colour mosaic','Logos','Logo / square','#143947','tiles mosaic creative arts design studio geometric logo blue coral',
  'An editable tile composition for an arts, studio or design business.',[
   r('Top left tile',25,13,23,23,'#f8bd86'),o('Top right tile',52,13,23,23,'#ed8c8a'),
   o('Bottom left tile',25,40,23,23,'#a6d6ce'),r('Bottom right tile',52,40,23,23,'#ffffff'),
   t('Name','Mosaic',24,74,70,13,'#ffffff','display'),
  ]),
];

graphicTemplates.push(...companyTemplates);

// Photography sits below the copy and remains independently editable.
const editorialTemplates = [
 template('photo-bakery','Fresh from the oven','Social media','Instagram portrait','#fff0d8','photo bakery launch retail warm food croissant cafe social menu','A full-width pastry photo and warm editorial type for a bakery announcement.',[
  photo('Bakery photo','graphic-bakery.webp',0,0,100,56),r('Raspberry strip',0,56,100,2,'#a72643'),r('Price rule',8,85,64,.55,'#a72643'),
  logo(7,6,28,9),t('Headline','Fresh from\nthe oven.',8,62,85,11,'#542236','serif'),
  t('Details','BAKED DAILY    /    PRE-ORDER FOR COLLECTION',8,91,86,3.2,'#7a2950'),
 ]),
 template('photo-founder','Founder spotlight','Social media','Instagram portrait','#e9e3ef','people founder announcement portrait creator spotlight pink editorial brand photo meet the team','Put a face to the business with a portrait and oversized editorial typography.',[
  r('Lavender field',0,0,100,49,'#c7b9dd'),photo('Portrait','graphic-portrait.webp',47,13,53,87),r('Navy caption bar',0,87,100,13,'#23243d'),
  logo(6,6,30,10),r('Headline backing',4,35,53,25,'#e9e3ef'),t('Headline','Meet the\nfounder.',7,38,50,10,'#23243d','display'),
  t('Named founder','YOUR NAME',7,66,35,5,'#432754'),t('Caption','YOUR STUDIO  ·  YOUR STORY  ·  SOUTH AFRICA',7,92,88,3.2,'#f9f3fb'),
 ]),
 template('photo-ceramics','Slow-made workshop','Flyers & posters','Flyer / A5','#eee3d4','pottery painting ceramics workshop event artist photo flyer wood rust terracotta craft','A tactile layout for a demonstration, community event or hands-on workshop.',[
  photo('Ceramics photo','graphic-ceramics.webp',0,0,100,54),r('Dark brown footer',0,84,100,16,'#34271d'),
  logo(7,5,28,9),r('Accent',7,60,12,1.1,'#a74b2d'),
  t('Event title','Make something\nwith us.',7,64,86,9.5,'#362b24','serif'),
  t('When','SATURDAY  ·  10:00',7,89,85,3.7,'#f3e6d8'),t('Action','BOOK A PLACE',63,94,35,3.1,'#e3a480'),
 ]),
 template('photo-run-club','Saturday run club','Banners','Event banner','#102d35','running outdoor fitness sports landscape banner wellness community athlete photo','Bold italic-style typography and a photo area for a community activity.',[
  photo('Run photograph','graphic-runner.webp',65,0,35,100),r('Highlight seam',63,0,2,100,'#d6fa28'),r('Time bar',7,76,48,13,'#d6fa28'),
  logo(6,9,21,20),t('Title','Saturday\nRun Club',6,33,53,10,'#ffffff','display'),t('When and where','06:30  /  MEET AT THE TRAILHEAD',9,80,44,2.6,'#102d35'),
 ]),
 template('photo-business-profile','Team-led business profile','Company profiles','Company profile / A4','#f6f4ed','corporate business company profile about capabilities team photo document marketing','Give prospects a quick look at your team, capabilities and contact details.',[
  photo('Team photograph','business-team.jpg',0,0,100,33),r('Evergreen identity panel',0,27,100,25,'#1c4b47'),
  logo(7,29,28,9),t('Business name','Your Business',7,39,86,9.4,'#ffffff','serif'),
  t('Section heading','What we deliver',7,58,86,6,'#1c4b47','serif'),
  t('Capability one','01   Services and capabilities\n02   Relevant experience\n03   How to work with us',7,68,87,4.4,'#2a453e'),
  r('Contact rule',7,86,87,.8,'#1c4b47'),t('Contact','HELLO@EXAMPLE.COM   /   WWW.EXAMPLE.COM',7,90,87,3,'#1c4b47'),
 ]),
 template('photo-grow-slide','Growth strategy slide','Presentations','Presentation / 16:9','#123d42','slide pitch deck strategy annual goals report garden plants growth roots plan editorial photo','A deep teal opener with a photographic metaphor for growth.',[
  photo('Garden photograph','graphic-garden.webp',59,0,41,100),r('Grid strip',0,91,59,2,'#d6fa28'),r('Short rule',7,30,15,1,'#d6fa28'),
  logo(6,7,25,17),t('Title','Built to\ngrow.',6,37,51,9.5,'#ffffff','serif'),
  t('Context','YOUR BUSINESS  /  GROWTH STRATEGY',7,80,48,2.6,'#d6fa28'),
 ]),
 template('photo-creative-card','Portfolio business card','Business cards','Business card','#fff3e7','identity creative studio architecture business card small stationery photo tan editorial',
  'A warm contact card built around a single image of the work.',[
   photo('Creative work photo','creative-work.jpg',59,0,41,100),r('Spine',56,0,3,100,'#a35035'),
   logo(5,7,28,19),t('Name','Your Name',6,39,49,7.5,'#412d2d','serif'),
   t('Job','DESIGNER',6,58,49,3.1,'#a35035'),t('Contact','hello@example.com\n010 000 0000',6,71,49,3.38,'#412d2d','sans',400),
 ]),
 template('photo-email-avatar','Portrait email signature','Email signatures','Email signature','#f7f3ec','email footer staff profile portrait image signature contact light professional olive',
  'A compact photo-led footer that puts a face to an email without obscuring the contact details.',[
   photo('Staff portrait','graphic-portrait.webp',0,0,26,100),r('Olive border',26,0,1.1,100,'#6a7543'),
   logo(75,9,22,22),t('Contact name','Your Name',33,17,43,6.3,'#343c2c','serif'),
   t('Role','YOUR ROLE  /  YOUR BUSINESS',33,45,62,3.2,'#4b5b36'),
   r('Contact rule',33,59,59,.8,'#9ea780'),t('Contact','hello@example.com  ·  www.example.com',33,70,64,3.25,'#343c2c','sans',400),
 ]),
 template('photo-product-catalogue','Market produce flyer','Flyers & posters','Flyer / A5','#fcf5dc','farm garden landscape market greenhouse retail organic produce flyer a5 photo','A market flyer with an ample photo field and a short availability message.',[
  photo('Garden produce photo','graphic-garden.webp',0,0,100,58),r('Orange corner',78,50,22,8,'#d56733'),
  logo(7,5,29,10),t('Headline','Grown close\nto home.',7,63,87,11,'#344930','display'),
  r('Contact divider',7,87,86,.72,'#7b885c'),t('Contact','ORDER YOUR SEASONAL BOX   /   YOUR WEBSITE',7,92,87,3,'#344930'),
 ]),
];

type TemplateDecoration={
 photo?: {file:string;label:string;area:[number,number,number,number];after:string};
 logoArea?:[number,number,number,number];
};
const decorations:Record<string,TemplateDecoration>={
 introduction:{photo:{file:'graphic-portrait.webp',label:'Replaceable portrait',area:[57,37,43,48],after:'Portrait backing'},logoArea:[67,8,26,10]},
 event:{photo:{file:'graphic-ceramics.webp',label:'Event photograph',area:[64,21,28,58],after:'Footer band'},logoArea:[64,4,28,10]},
 offer:{photo:{file:'graphic-bakery.webp',label:'Product photograph',area:[55,21,37,49],after:'Product backing'},logoArea:[71,6,22,9]},
 certificate:{logoArea:[74,8,18,10]},
 slide:{photo:{file:'business-team.jpg',label:'Team photograph',area:[63,16,31,54],after:'Accent rule'},logoArea:[69,77,23,13]},
 story:{photo:{file:'creative-work.jpg',label:'Studio photograph',area:[9,17,82,49],after:'Image backing'},logoArea:[68,4,24,7]},
 'business-card':{logoArea:[71,71,26,20]},
 'web-banner':{photo:{file:'digital-support.jpg',label:'Services photo',area:[67,0,33,100],after:'Accent'},logoArea:[70,5,26,23]},
 editorial:{photo:{file:'creative-work.jpg',label:'Studio notebook',area:[65,12,25,25],after:'Accent rule'},logoArea:[17,83,22,9]},
 'business-card-line':{logoArea:[72,11,24,17]},
 'business-card-grid':{logoArea:[8,75,27,19]},
 'event-ribbon':{photo:{file:'business-team.jpg',label:'Speaker photo',area:[69,0,31,100],after:'Underline'},logoArea:[74,72,22,20]},
 'banner-invitation':{photo:{file:'graphic-bakery.webp',label:'Market photograph',area:[71,3,29,97],after:'Rise mark'},logoArea:[74,74,22,19]},
 'profile-overview':{photo:{file:'business-team.jpg',label:'Workspace photograph',area:[65,23,27,26],after:'Lower line'},logoArea:[71,78,21,7]},
 'profile-capabilities':{photo:{file:'digital-support.jpg',label:'Example project photo',area:[74,62,23,28],after:'Footer treatment'},logoArea:[74,8,23,10]},
 'slide-approach':{logoArea:[75,6,19,15]},
 'slide-results':{logoArea:[69,75,20,12]},
 'signature-studio':{logoArea:[71,3,25,25]},
 'signature-classic':{logoArea:[67,8,27,27]},
 'flyer-services':{photo:{file:'business-workspace.jpg',label:'Example service photo',area:[58,8,42,38],after:'Corner accent'},logoArea:[72,88,22,9]},
 'flyer-programme':{photo:{file:'graphic-ceramics.webp',label:'Workshop photograph',area:[71,23,29,39],after:'Footer seam'},logoArea:[67,6,23,11]},
};

for (const entry of graphicTemplates){
 const decoration=decorations[entry.id];
 if(!decoration)continue;
 const layers=entry.design.layers;
 if(decoration.photo){
  const spec=decoration.photo,index=layers.findIndex(item=>item.label===spec.after);
  layers.splice(index+1,0,photo(spec.label,spec.file,...spec.area));
 }
 if(decoration.logoArea)layers.push(logo(...decoration.logoArea));
}

graphicTemplates.splice(1,0,...editorialTemplates);
graphicTemplates.push(...logoTemplates);
graphicTemplates.unshift(saturdayTemplate,...editorialCollection);

export function suggestGraphicTemplates(query:string,category?:GraphicCategory){
 const words=[...new Set(query.toLowerCase().split(/[^a-z0-9]+/).filter(word=>word.length>2))].slice(0,20);
 const catalogue=category?graphicTemplates.filter(template=>template.category===category):graphicTemplates;
 if(!words.length)return catalogue;
 return catalogue.map(template=>{
  const title=(template.name+' '+template.category).toLowerCase();
  const context=(template.tags+' '+template.format+' '+template.guidance).toLowerCase();
  const score=words.reduce((total,word)=>total+(title.includes(word)?3:context.includes(word)?1:0),0);
  return {template,score};
 }).filter(result=>result.score>0).sort((a,b)=>b.score-a.score).map(result=>result.template);
}
