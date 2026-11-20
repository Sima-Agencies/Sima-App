export type GraphicLayer = {
 id:string; kind:'text'|'rectangle'|'ellipse'|'image'; label:string; x:number; y:number; width:number; height:number;
 color:string; text:string; fontSize:number; font:'sans'|'serif'|'display'; weight:400|700; opacity:number; src:string;
};
export type GraphicDocument = {title:string; width:number; height:number; background:string; layers:GraphicLayer[]};
export type GraphicTemplate = {id:string; name:string; format:string; tags:string; guidance:string; design:GraphicDocument};
export const graphicFormats = [
 ['Instagram portrait',1080,1350],['Square post',1080,1080],['Story or status',1080,1920],
 ['Poster / A4',2480,3508],['Certificate / A4 landscape',3508,2480],['Presentation / 16:9',1920,1080],
 ['Business card',1050,600],['Web banner',1600,600],
] as const;
const layer = (kind:GraphicLayer['kind'],label:string,x:number,y:number,width:number,height:number,color:string,more:Partial<GraphicLayer>={}):GraphicLayer=>
 ({id:label.toLowerCase().replaceAll(' ','-'),kind,label,x,y,width,height,color,text:'',fontSize:6,font:'sans',weight:400,opacity:100,src:'',...more});
const t=(label:string,text:string,x:number,y:number,width:number,fontSize:number,color:string,font:GraphicLayer['font']='sans',weight:GraphicLayer['weight']=700)=>
 layer('text',label,x,y,width,20,color,{text,fontSize,font,weight});
const r=(label:string,x:number,y:number,width:number,height:number,color:string)=>layer('rectangle',label,x,y,width,height,color);
const o=(label:string,x:number,y:number,width:number,height:number,color:string)=>layer('ellipse',label,x,y,width,height,color);
export const graphicTemplates:GraphicTemplate[]=[
 {id:'introduction',name:'Bold introduction',format:'Instagram portrait',tags:'social instagram people brand bio team introduction',guidance:'A strong type-led opening, graphic accents and a position for your own portrait.',
  design:{title:'Bold introduction',width:1080,height:1350,background:'#f1ece3',layers:[
   o('Portrait backing',53,37,49,48,'#dfbbff'),r('Footer panel',0,85,100,15,'#242127'),r('Title rule',9,26,19,1,'#563e73'),
   t('Eyebrow','MEET THE TEAM',9,13,80,4,'#563e73'),t('Headline','Good to\nmeet you.',9,31,83,13,'#242127','display'),
   t('Supporting text','A short introduction goes here.',10,68,42,4,'#242127','sans',400),t('Footer','YOUR BUSINESS  /  @YOURHANDLE',9,90,84,3.7,'#ffffff')
  ]}},
 {id:'event',name:'Headline event',format:'Poster / A4',tags:'poster church worship community event concert flyer conference',guidance:'A full-width headline and date-led hierarchy for readable print and social promotions.',
  design:{title:'Headline event',width:2480,height:3508,background:'#171923',layers:[
   r('Side stripe',82,0,18,100,'#302b62'),o('Event marker',64,11,26,19,'#f5bb62'),r('Footer band',0,81,100,19,'#302b62'),
   t('Organisation','PRESENTED BY YOUR ORGANISATION',8,10,84,3,'#f5bb62'),t('Headline','A night\nto remember',8,29,83,11,'#ffffff','display'),
   t('Event date','DATE  /  TIME',8,65,84,5,'#f5bb62'),t('Venue','Venue and booking details',8,86,84,4,'#ffffff')
  ]}},
 {id:'offer',name:'Product drop',format:'Square post',tags:'event sales offer promotion product launch retail social square',guidance:'A punchy offer block with breathing room for a product image and a short call to action.',
  design:{title:'Product drop',width:1080,height:1080,background:'#142a23',layers:[
   o('Product backing',44,21,48,48,'#bccfff'),r('Offer ribbon',7,79,86,12,'#e1fa70'),
   t('Brand','NEW COLLECTION',7,9,74,4,'#e1fa70'),t('Headline','Meet the\nnew range',7,29,57,11,'#ffffff','display'),
   t('Call to action','AVAILABLE NOW  →',11,83,73,4.8,'#142a23')
  ]}},
 {id:'certificate',name:'Recognition certificate',format:'Certificate / A4 landscape',tags:'award certificate appreciation education achievement',guidance:'A formal landscape layout with a prominent name, presentation date and signature areas.',
  design:{title:'Recognition certificate',width:3508,height:2480,background:'#f6f0e4',layers:[
   r('Frame',3,4,94,92,'#ad824f'),r('Paper',3.5,4.7,93,90.6,'#f6f0e4'),r('Upper rule',37,23,26,.5,'#ad824f'),
   t('Heading','Certificate of recognition',19,29,72,5.2,'#3d302c','serif'),
   t('Awarded to','PRESENTED TO',19,42,60,2.5,'#7f5e3e'),t('Recipient','Recipient Name',19,48,70,7,'#3d302c','serif'),
   t('Citation','For dedication and outstanding contribution.',19,67,67,3.1,'#3d302c','sans',400),
   t('Signature','SIGNATURE                         DATE',19,83,67,2.6,'#7f5e3e')
  ]}},
 {id:'slide',name:'Presentation opener',format:'Presentation / 16:9',tags:'presentation slide pitch deck team corporate talk',guidance:'A wide, restrained opening slide with strong headline hierarchy.',
  design:{title:'Presentation opener',width:1920,height:1080,background:'#22242a',layers:[
   o('Accent disc',64,17,29,49,'#bce1d8'),r('Accent rule',8,29,12,.9,'#bce1d8'),
   t('Speaker','YOUR BUSINESS  /  PRESENTATION',8,16,79,2.6,'#bce1d8'),t('Title','Clear ideas.\nBetter outcomes.',8,37,82,7.4,'#ffffff','display'),
   t('Footer','Presenter  /  Date',8,85,83,2.5,'#bce1d8')
  ]}},
 {id:'story',name:'Behind the scenes',format:'Story or status',tags:'story status whatsapp social reel photo update vertical',guidance:'A tall, mobile-first layout with safe margins at the top and bottom.',
  design:{title:'Behind the scenes',width:1080,height:1920,background:'#380f2e',layers:[
   r('Image backing',9,17,82,54,'#bb526c'),o('Detail',68,62,24,13,'#ffbc8a'),
   t('Kicker','A DAY IN THE STUDIO',9,9,82,4.2,'#ffbc8a'),t('Headline','Behind\nthe scenes',9,61,83,13,'#ffffff','display'),
   t('Footer','Follow along for the next update.',9,89,81,3.7,'#ffffff','sans',400)
  ]}},
 {id:'business-card',name:'Studio business card',format:'Business card',tags:'identity business card contact networking',guidance:'A compact brand card with a clear contact area.',
  design:{title:'Studio business card',width:1050,height:600,background:'#e9e2f2',layers:[
   r('Accent panel',70,0,30,100,'#493569'),o('Accent emblem',74,27,23,39,'#dce883'),t('Name','Your Name',8,26,60,8.5,'#2f2440','display'),
   t('Role','Designer  /  Your Business',8,48,57,4,'#493569'),t('Contact','hello@example.com\nwww.example.com',8,71,58,3.5,'#2f2440','sans',400)
  ]}},
 {id:'web-banner',name:'Service banner',format:'Web banner',tags:'web website banner services cover linkedin facebook landscape',guidance:'A wide banner with a short message and a strong call to action.',
  design:{title:'Service banner',width:1600,height:600,background:'#203342',layers:[
   r('Image panel',67,0,33,100,'#3c6374'),o('Accent',69,20,24,61,'#f0c373'),
   t('Eyebrow','WHAT WE DO',7,17,59,2.8,'#f0c373'),t('Headline','Made for your next step',7,33,56,6.5,'#ffffff','display'),
   t('Action','EXPLORE OUR SERVICES',7,77,57,2.9,'#f0c373')
  ]}},
 {id:'editorial',name:'Editorial social',format:'Instagram portrait',tags:'social editorial elegant quote typography magazine minimal',guidance:'Generous white space and serif display type for quotes, tips and announcements.',
  design:{title:'Editorial social',width:1080,height:1350,background:'#e4eee8',layers:[
   r('Paper card',8,7,84,86,'#fff9ed'),r('Accent rule',16,24,14,.8,'#32695f'),
   t('Eyebrow','NOTES FROM THE STUDIO',16,15,69,3.3,'#32695f'),t('Headline','Good work\ntakes care.',16,34,69,11,'#24342c','serif'),
   t('Supporting line','Add a short message your audience can keep.',16,72,69,4.3,'#24342c','sans',400)
  ]}},
];
export function suggestGraphicTemplates(query:string){
 const words=query.toLowerCase().split(/[^a-z0-9]+/).filter(word=>word.length>2);
 return graphicTemplates.map(template=>({template,score:words.filter(word=>(template.name+' '+template.tags+' '+template.format).toLowerCase().includes(word)).length}))
  .sort((a,b)=>b.score-a.score).map(result=>result.template);
}
