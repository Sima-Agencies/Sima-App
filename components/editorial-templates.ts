import type {GraphicCategory,GraphicLayer,GraphicTemplate} from './templates';

type Box = [number,number,number,number];
const full:Box=[0,0,100,100];
const L=(kind:GraphicLayer['kind'],label:string,[x,y,width,height]:Box,color:string,more:Partial<GraphicLayer>={}):GraphicLayer=>
 ({id:label.toLowerCase().replace(/[^a-z0-9]+/g,'-'),kind,label,x,y,width,height,color,text:'',fontSize:6,font:'sans',weight:700,opacity:100,src:'',...more});
const rect=(label:string,box:Box,color:string,radius=0)=>L('rectangle',label,box,color,{radius});
const ink=(label:string,value:string,box:Box,fontSize:number,color:string,font:GraphicLayer['font']='geometric',weight:400|700=700)=>L('text',label,box,color,{text:value,fontSize,font,weight});
const phot=(label:string,file:string,box:Box, more:Partial<GraphicLayer>={})=>L('image',label,box,'#ffffff',{src:'/assets/'+file,...more});
const hero=(file:string)=>phot('Full background photo',file,full,{layerRole:'background'});
const logo=(box:Box)=>phot('Replaceable business logo','graphic-logo-placeholder.png',box,{brandSlot:'logo',imageFit:'contain'});
const tone=(color:string,end:string,from:number,to:number, direction:GraphicLayer['gradientDirection']='down')=>L('gradient','Background colour filter',full,color,{layerRole:'overlay',secondaryColor:end,gradientStart:from,gradientEnd:to,gradientDirection:direction});
const pattern=(kind:GraphicLayer['texture'],color:string,opacity:number,box:Box=full)=>L('texture','Background '+kind,box,color,{layerRole:'texture',texture:kind,opacity});
const portrait=(label:string,file:string,box:Box)=>phot(label,file,box,{imageFit:'contain'});
const band=(color:string)=>rect('Footer band',[0,87,100,13],color);
const textBox=(x:number,y:number,w=85,h=18):Box=>[x,y,w,h];
const portraitSize:[number,number]=[1080,1350],square:[number,number]=[1080,1080],cardSize:[number,number]=[1050,600],a4:[number,number]=[2480,3508];
function design(id:string,name:string,category:GraphicCategory,size:[number,number],background:string,tags:string,layers:GraphicLayer[]):GraphicTemplate{
 const formats={1080:size[1]===1080?'Square post':'Social portrait',1050:'Business card',2480:'A4 portrait',1748:'A5 flyer',1920:'16:9 landscape'};
 return {id,name,category,format:formats[size[0] as keyof typeof formats],tags,guidance:tags,design:{title:name,width:size[0],height:size[1],background,layers}};
}
const f='Flyers & posters', c='Business cards', p='Company profiles', s='Social media';
const people=['studio-ceremony.webp','studio-speaker.webp','studio-social.webp'];

const cards=[
 design('navy-mint-front','Mint studio card · Brand side',c,cardSize,'#102a38','Geometric business card with curved accents and space for a QR',[
  pattern('contour','#7bd5bc',18),rect('Mint corner',[62,-5,37,79],'#7bd5bc',38),rect('QR panel',[72,23,17,32],'#ffffff',6),
  logo([8,15,17,23]),ink('Company name','NORTHLINE',textBox(8,43,58),8.1,'#f6fffb'),ink('Wordmark line','DESIGN & TECHNOLOGY',textBox(9,62,50),3.4,'#7bd5bc','mono'),
  ink('Tagline','Practical ideas. Built well.',textBox(9,82,61),3.4,'#ffffff','sans',400),ink('QR instruction','ADD QR',textBox(73,61,15),2.6,'#102a38','mono'),
 ]),
 design('navy-mint-back','Mint studio card · Contact side',c,cardSize,'#f5fbf7','Matching professional contact side with editable name and links',[
  pattern('grid','#7bbca8',13),rect('Mint repeat',[92,18,11,83],'#73cbb1',28),rect('Dark footer corner',[92,70,10,30],'#102a38',30),
  logo([8,23,20,24]),ink('Company','NORTHLINE',textBox(7,56,28),5.2,'#102a38'),rect('Separator',[35,16,1,67],'#478f7d'),
  ink('Contact name','ALEX MORGAN',textBox(41,22,50),5.7,'#102a38'),ink('Job title','Studio director',textBox(41,36,48),3.7,'#146d5e'),
  ink('Contact lines','hello@example.com\n+27 00 000 0000\nexample.com',textBox(41,52,49,42),3.25,'#173844','mono',400)
 ]),
 design('olive-contour-front','Contour card · Contact side',c,cardSize,'#eef0e7','Olive split layout professional business card with curved contour pattern',[
  pattern('contour','#31554a',17),rect('Olive block',[0,0,53,100],'#294138'),rect('Contact tab',[50,27,8,45],'#d8bc7e',19),logo([67,15,19,27]),
  ink('Contact name','TAYLOR ROBERTS',textBox(7,18,43),5.4,'#f9edcb'),ink('Role','Managing partner',textBox(7,33,42),3.2,'#c8d8c8','serif',400),
  ink('Contact info','+27 00 000 0000\nhello@example.com\nJohannesburg, ZA',textBox(7,55,40,35),3.1,'#f9f8ee','mono',400),ink('Company name','FIELDWORK',textBox(63,51,32),4.8,'#294138')
 ]),
 design('olive-contour-back','Contour card · Brand side',c,cardSize,'#294138','Matching fully editable logo centred on green contour topographic pattern',[
  pattern('contour','#d8bc7e',26),rect('Brand inset',[21,20,58,60],'#294138',18),logo([42,23,16,26]),
  ink('Business name','FIELDWORK',textBox(33,58,49),5.5,'#e7cc92','classic'),ink('Tagline','BUILT WITH INTENT',textBox(35,72,49),2.6,'#e7cc92','mono')
 ])
];

const cover=(id:string,name:string,photo:string,base:string,accent:string,overline:string,headline:string,intro:string)=>design(id,name,p,a4,base,'Editorial A4 cover with editable photo, overlay, logo and headline',[
 hero(photo),tone(base,base,13,99),pattern('grid','#ffffff',13),logo([7,6,12,11]),
 rect('Accent bar',[7,47,19,1.2],accent),ink('Kicker',overline,textBox(7,52),3.3,accent,'mono'),
 ink('Cover headline',headline,textBox(7,58,88,25),12,'#ffffff','classic'),ink('Description',intro,textBox(8,82,69,11),3.9,'#ffffff','sans',400),
 rect('Bottom margin stripe',[8,94,84,.45],accent)
]);
const interior=(id:string,name:string,base:string,accent:string)=>design(id,name,p,a4,base,'Companion company profile about page with editable capability columns and photo',[
 rect('Upper margin',[0,0,100,29],accent),pattern('grid','#ffffff',22,[0,0,100,29]),logo([8,5,20,11]),
 ink('Page heading','WHAT WE DO',textBox(8,18,90),7.8,'#ffffff'),phot('Team photo','business-team.jpg',[8,34,84,28],{maskShape:'angled'}),
 ink('First column label','01 / STRATEGY',textBox(8,67,41),4.3,accent,'mono'),ink('First column copy','We turn a clear brief into a practical plan for your team.',textBox(8,73,39,19),4,'#152331','sans',400),
 ink('Second column label','02 / DELIVERY',textBox(52,67,40),4.3,accent,'mono'),ink('Second column copy','We make the work visible, from the first milestone to launch.',textBox(52,73,40,19),4,'#152331','sans',400),
 rect('Lower rule',[8,92,84,.5],accent),ink('Contact line','EXAMPLE.COM     /     JOHANNESBURG',textBox(8,94,85),2.9,accent,'mono')
]);

export const editorialCollection:GraphicTemplate[]=[
 design('ceremony-blue','Blue ceremony invitation',f,square,'#a4dceb','Formal blue ceremony invitation with a transparent portrait and editable layered ribbons',[
  tone('#b5effb','#1365b4',100,100,'across'),pattern('contour','#ffffff',19),rect('Blue headline panel',[32,18,61,60],'#0d3d77',13),
  logo([7,5,11,12]),portrait('Replaceable ceremony portrait',people[0],[0,21,53,80]),
  ink('Invitation','YOU ARE INVITED',textBox(48,24,42),3.4,'#c1eaff','mono'),ink('Headline','Induction\nCeremony',textBox(48,31,45,26),8.6,'#ffffff'),
  ink('Programme','A celebration of the next step',textBox(49,55,40),3.6,'#f4fdff','sans',400),
  rect('Date banner',[12,81,80,13],'#0e3266',40),ink('Date and venue','14 AUG   /   10:00   /   MAIN AUDITORIUM',textBox(17,85,72,8),3.25,'#ffffff','mono')
 ]),
 design('creator-lineup','Creator bootcamp lineup',f,portraitSize,'#fffaf3','Playful education and speaker lineup with shaped photo frames and grid',[
  pattern('grid','#315976',16),logo([8,4,12,10]),L('star','Sticker star',[79,5,11,9],'#efb73c'),rect('Pink year badge',[77,18,16,8],'#f48eaf',28),
  ink('Headline','STORY\nLAB',textBox(7,16,70,27),17,'#263b55','rounded'),ink('Year','2027',textBox(79,20,14,5),3.7,'#152331','mono'),
  ink('Subtitle','A practical bootcamp for mobile creators',textBox(8,43,84),4.1,'#203343','sans',400),
  ...people.flatMap((file,i)=>{const x=8+i*29;return [
   rect('Speaker backing '+i,[x,54,25,25],['#fbc26b','#87d7d6','#f6a2bc'][i],19),
   phot('Speaker photo '+i,file,[x,54,25,25],{maskShape:'arch'}),
   ink('Speaker name '+i,['LERATO','THABO','NALEDI'][i],textBox(x,81,26,7),3.6,'#213549','mono')
  ]}),band('#263b55'),ink('Date','2–6 AUGUST   /   ONLINE WORKSHOP',textBox(8,91,86,8),3.4,'#ffffff','mono')
 ]),
 design('cobalt-summit','Cobalt business summit',f,portraitSize,'#101b40','Serious business summit with grunge, cobalt filters and cutout speakers',[
  hero('business-workspace.jpg'),tone('#09122c','#1749cd',91,66),pattern('grain','#e4f1ff',42),
  logo([7,5,10,8]),ink('Edition','THE NEXT CHAPTER     /     2027',textBox(22,8,72),3.0,'#e5edff','mono'),
  ink('Heading one','BUSINESS',textBox(7,14,90),14.6,'#ffffff','display'),ink('Heading two','SUMMIT',textBox(7,25,90),17,'#79aaff','display'),
  rect('Date capsule',[8,41,58,7],'#1c377b',42),ink('Date','21 NOVEMBER  /  10 AM',textBox(12,43,56,6),3.4,'#ffffff','mono'),
  portrait('Keynote speaker',people[1],[32,45,68,50]),portrait('Panel speaker',people[0],[2,53,46,39]),
  band('#0a1941'),ink('Call to action','IDEAS  INTO  ACTION',textBox(8,90,85,11),6.6,'#ffffff','display'),
 ]),
 design('paper-faith','Sunday study poster',f,square,'#efe5d6','Bold paper grunge with condensed type, striking colour blocks and book motif',[
  pattern('grain','#352a22',44),pattern('contour','#8d7c6b',16),logo([9,5,13,13]),
  ink('Eyebrow','WEEKLY STUDY GROUP',textBox(27,10,74),3.5,'#652c22','mono'),ink('Headline','BIBLE',textBox(8,23,88),23,'#201e1c','display'),
  ink('Subhead','STUDY',textBox(8,44,88),24,'#ac2d22','display'),L('diamond','Illustration backing',[61,49,35,39],'#221b17'),
  L('rectangle','Open book left',[68,62,12,15],'#f9ecda',{rotation:-12,radius:12}),L('rectangle','Open book right',[80,62,12,15],'#f9ecda',{rotation:12,radius:12}),
  rect('Event details bar',[8,80,48,12],'#201e1c',10),ink('Event details','TUESDAYS  /  18:00',textBox(11,84,43,8),3.3,'#ffffff','mono')
 ]),
 design('lime-founder','Lime founder profile',s,square,'#f3f1e6','Bold editorial introduction with a transparent cutout, lime shapes and contour pattern',[
  pattern('contour','#344640',16),rect('Lime lower stripe',[0,70,100,4],'#d1f625'),rect('Dark green base',[0,74,100,26],'#13382d'),
  L('ellipse','Lime portrait halo',[53,13,47,69],'#d1f625'),portrait('Founder cutout',people[1],[47,12,53,88]),logo([7,6,10,11]),
  ink('Overline','FOUNDER PROFILE',textBox(8,23,57),3.5,'#13382d','mono'),ink('Headline','MEET\nTHE\nMAKER',textBox(7,32,62,42),12.6,'#142c24','display'),
  ink('Caption','FROM IDEA TO IMPACT',textBox(8,84,56,10),3.7,'#ddff58','mono'),
 ]),
 design('night-expo','City careers expo',f,portraitSize,'#122251','Immersive full background photo with gradient filter and outlined information band',[
  hero('studio-johannesburg.webp'),tone('#0b347b','#100a2c',42,82),pattern('grid','#afd5ff',23),logo([8,6,11,9]),
  ink('Headline','CITY\nCAREERS',textBox(7,18,89,35),18,'#bae5ff','display'),ink('Secondary heading','EXPO + NETWORKING',textBox(8,53,82,10),6,'#ffffff'),
  ink('Tagline','Meet the people shaping what’s next.',textBox(8,66,70,15),4.5,'#afc9ff','serif',400),
  rect('Bottom frame',[6,81,88,14],'#274dd1',8),ink('Date and venue','26 MARCH    11AM–4PM\nCITY CONVENTION CENTRE',textBox(11,84,78,11),3.8,'#ffffff','mono')
 ]),
 design('hot-social','After Hours social poster',f,portraitSize,'#fe7227','Playful nightlife poster with a transparent portrait, pop colour and confetti',[
  tone('#e93825','#fff4d7',100,100),pattern('confetti','#fffdf2',32),logo([7,4,11,8]),
  ink('Header','THE WEEKEND CLUB',textBox(25,7,69),3.2,'#fff5ed','mono'),
  ink('Headline','AFTER\nHOURS',textBox(8,16,89,38),19,'#ffffff','display'),
  L('star','Outline sticker',[70,43,17,15],'#fff1b6'),portrait('Replaceable nightlife portrait',people[2],[22,36,67,63]),
  rect('Date panel',[7,68,21,16],'#ac2419',20),ink('Date','8 AUG\n8PM',textBox(10,70,16,14),4.4,'#ffffff','display'),
  band('#fff2d3'),ink('Venue','THE COURTYARD    /    JOHANNESBURG',textBox(7,92,87,8),3.45,'#8d1a18','mono'),
 ]),
 design('orchid-app','Orchid app launch',s,portraitSize,'#b0a1fc','Product launch with native editable phone mockup and label chips',[
  tone('#674ae2','#fbf8ff',100,100),pattern('dots','#f3eaff',22),logo([8,6,12,10]),ink('Brand','ORCHID',textBox(22,8,52),4.7,'#ffffff'),
  ink('Headline','One app.\nRoom to grow.',textBox(8,18,88,26),10.2,'#ffffff'),
  L('mockup','Phone mockup',[30,42,42,43],'#272244',{src:'/assets/digital-support.jpg',radius:8}),
  ...[[7,49,'Bookings'],[59,59,'Reports'],[9,68,'Reminders']].flatMap(([x,y,copy],i)=>[
   rect('Feature chip '+i,[Number(x),Number(y),32,6],'#ffffff',42),
   ink('Feature '+i,String(copy),[Number(x)+3,Number(y)+1.5,27,5],3.3,'#34216d'),
  ]),
  ink('Action','Explore the workspace',textBox(8,89,84,10),5,'#34216d','rounded')
 ]),
 design('care-leaders','Care leadership campaign',f,portraitSize,'#0b2838','Professional full-photo campaign with a dark filter, line pattern and editorial text',[
  hero('business-team.jpg'),tone('#092538','#052331',24,99),L('ellipse','Cyan accent shape',[-17,-20,65,52],'#37b3d7',{opacity:85}),pattern('contour','#83ddef',12),
  logo([7,6,14,10]),ink('Eyebrow','HEALTHCARE / LEADERSHIP',textBox(8,51,80),3.4,'#91ddf5','mono'),
  ink('Headline','Good care starts\nwith good systems.',textBox(8,58,88,29),8.8,'#ffffff','serif'),
  ink('Supporting text','Celebrating the people who keep care moving.',textBox(8,82,77,12),4,'#d9f1f7','sans',400)
 ]),
 ...cards,
 cover('blueprint-profile-cover','Blueprint profile · Cover','business-workspace.jpg','#102a4d','#7fceff','BUSINESS PROFILE','BUILDING\nWHAT’S NEXT','Capabilities, people and selected work'),
 interior('blueprint-profile-inside','Blueprint profile · Services','#f4f7f9','#244d75'),
 cover('warm-profile-cover','Fieldwork profile · Cover','creative-work.jpg','#302212','#f9bf69','OUR COMPANY','WORK MADE\nWITH CARE','A closer look at our studio and process'),
 interior('warm-profile-inside','Fieldwork profile · Services','#fff8eb','#784923'),
 design('wellness-flyer','Wellness open day',f,[1748,2480],'#f8e6ee','Community awareness flyer with editable arch and date',[
  pattern('dots','#ad4574',26),logo([8,6,14,9]),rect('Rose backdrop',[49,20,44,65],'#b73a6f',24),
  phot('Portrait or guest photo',people[0],[45,18,50,69],{imageFit:'contain'}),ink('Title','WELLNESS\nOPEN DAY',textBox(7,23,53,23),9.5,'#692043','display'),
  ink('Details','Practical talks, check-ins and community support.',textBox(8,48,41,18),4.6,'#53243a','sans',400),band('#692043'),
  ink('Date','10 OCTOBER   /   COMMUNITY HALL',textBox(8,91,85,7),3.9,'#ffffff','mono')
 ]),
 design('community-market','Colour pop market',f,[1748,2480],'#fff2cd','Playful market flyer with a shaped product frame and editable confetti',[
  pattern('confetti','#ec763e',36),logo([8,6,15,10]),phot('Maker photo','graphic-ceramics.webp',[37,33,59,54],{maskShape:'arch'}),
  ink('Title','MAKERS\nMARKET',textBox(7,18,91,23),12.5,'#2d3444','rounded'),rect('Information tag',[7,50,38,21],'#ef7649',18),
  ink('Details','SATURDAY\n10 AM – 3 PM',textBox(10,55,33,16),4.5,'#291c23','mono'),band('#2d3444'),ink('Location','STUDIO COURTYARD',textBox(8,91,88,8),4.2,'#ffffff','mono')
 ]),
];

const marks=[
 {id:'open-fold',name:'Open Fold',bg:'#101c28',ink:'#96f6d5',shapes:[L('triangle','Fold upper',[20,20,29,35],'#96f6d5',{rotation:90}),L('triangle','Fold lower',[41,33,30,33],'#ffffff',{rotation:-90})]},
 {id:'ridgehouse',name:'Ridgehouse',bg:'#f5e4bf',ink:'#244432',shapes:[L('triangle','Ridge',[17,17,66,50],'#244432'),L('triangle','Peak inset',[35,30,30,25],'#f5e4bf'),rect('Foundation',[25,60,50,6],'#244432')]},
 {id:'loopline',name:'Loopline',bg:'#dfd4f4',ink:'#372052',shapes:[L('ellipse','Loop A',[20,22,40,39],'#372052'),L('ellipse','Loop B',[42,22,40,39],'#372052'),L('ellipse','Counter A',[30,32,20,19],'#dfd4f4'),L('ellipse','Counter B',[52,32,20,19],'#dfd4f4')]},
 {id:'grainmark',name:'Grainmark',bg:'#223222',ink:'#f9d77c',shapes:[L('diamond','Badge',[30,15,41,49],'#f9d77c'),L('star','Stamp',[40,26,21,26],'#223222')]},
 {id:'waypoint',name:'Waypoint',bg:'#f4efee',ink:'#852c46',shapes:[L('hexagon','Route shape',[23,18,53,44],'#852c46'),rect('Path cut',[42,15,11,36],'#f4efee',30),L('ellipse','Route marker',[41,43,13,13],'#f4efee')]},
 {id:'tilt-studio',name:'Tilt Studio',bg:'#272351',ink:'#f3b9fc',shapes:[L('rectangle','Primary bar',[25,18,22,46],'#f3b9fc',{rotation:24,radius:12}),L('rectangle','Second bar',[51,18,22,46],'#ffdc7a',{rotation:24,radius:12})]},
];
editorialCollection.push(...marks.map(mark=>design('mark-'+mark.id,mark.name+' logo','Logos',square,mark.bg,'Original editable logo mark with individually editable vector shapes and wordmark',[
 ...mark.shapes,ink('Editable wordmark',mark.name.toUpperCase(),textBox(8,71,88,17),9,mark.ink,'geometric'),
])));

editorialCollection.splice(15,0,
 design('violet-edge-card','Violet edge business card',c,cardSize,'#272352','Gradient business card with architectural type and fine rules',[
  tone('#28235a','#8e406e',100,100,'across'),pattern('grid','#f4cafd',15),rect('Vertical rule',[9,5,.5,89],'#dfa9dd'),rect('Baseline',[9,82,80,.55],'#dfa9dd'),
  logo([72,16,15,23]),ink('Brand name','LINEA',textBox(12,48,73),12.2,'#fff7ff','geometric'),ink('Contact','DESIGN OFFICE / EXAMPLE.COM',textBox(12,87,79),3.2,'#f5e0f4','mono')
 ]),
 design('marigold-card','Marigold emblem card',c,cardSize,'#f7c84b','Bold yellow business card with black emblem and standalone editable typography',[
  pattern('contour','#171719',13),rect('Black brand panel',[10,28,27,46],'#25211b',6),
  L('diamond','Emblem',[15,34,17,33],'#f7c84b'),L('star','Emblem insert',[20,39,7,13],'#25211b'),rect('Side line',[92,9,.6,82],'#25211b'),
  ink('Brand name','GOLDLINE',textBox(42,41,48),6.2,'#211e1a','geometric'),ink('Description','WORKS & TRADING',textBox(43,57,47),3.2,'#211e1a','mono'),
 ]),
 design('ribbon-awareness','Pink ribbon awareness flyer',f,[1748,2480],'#fff6fb','Awareness campaign flyer with editable ribbon pieces, schedule and shaped photo',[
  pattern('dots','#b7397e',20),logo([78,6,12,8]),
  L('rectangle','Ribbon long side',[16,11,10,65],'#b13d88',{rotation:24,radius:22}),L('ellipse','Ribbon loop',[8,12,27,30],'#dd69aa'),
  L('ellipse','Ribbon counter',[13,17,17,20],'#fff6fb'),L('rectangle','Ribbon short side',[23,43,9,37],'#e981b8',{rotation:-23,radius:17}),
  ink('Headline','AWARENESS\nDAY',textBox(40,21,57,25),9,'#802456','display'),ink('Supporting text','A community conversation about prevention, care and support.',textBox(40,46,53,19),4.4,'#392337','sans',400),
  rect('Pink schedule card',[40,67,52,11],'#a82b6e',13),ink('Schedule','24 OCTOBER / 10 AM',textBox(44,71,45,8),3.7,'#ffffff','mono'),band('#802456'),
  ink('Location','COMMUNITY CENTRE  /  OPEN TO ALL',textBox(8,91,84,8),3.7,'#ffffff','mono')
 ]),
 design('webinar-orange','Orange business webinar',f,[1748,2480],'#fbf7ee','Orange webinar sheet with a portrait cutout and editable topic and timing panels',[
  pattern('grid','#7d9da0',18),L('ellipse','Sea glass disk',[54,33,45,55],'#bfd5d2'),L('ellipse','Orange badge',[60,69,32,22],'#ec8f35'),logo([8,6,14,10]),
  ink('Headline','BUSINESS\nWEBINAR',textBox(8,20,82,23),11,'#212b2e','display'),ink('Session','How to build a smarter workflow',textBox(8,43,50,14),5,'#314c50'),
  ink('Date','25 MAY  /  10:00',textBox(8,65,52,10),4.2,'#af4d0a','mono'),portrait('Host portrait',people[0],[55,36,41,51]),
  band('#28484b'),ink('Call to action','BOOK YOUR PLACE  /  ONLINE SESSION',textBox(8,91,85,9),4,'#ffffff','mono')
 ]),
 design('travel-offer','Weekend travel offer',f,[1748,2480],'#eaf2f2','Travel offers with full photo, overlay, yellow sticker and editable price rows',[
  hero('studio-johannesburg.webp'),tone('#05344b','#0f2536',31,76),logo([7,5,13,10]),L('star','Offer sticker',[73,35,18,14],'#ffd55c'),
  ink('Headline','EXPLORE\nTHE CITY',textBox(7,17,82,29),14,'#ffffff','display'),
  rect('Weekend offers card',[8,53,84,34],'#f2f8f2',8),ink('Offer details','City walk   /   From R250\nMarket tour   /   From R320\nWeekend pass   /   From R650',textBox(13,60,74,25),5.1,'#163846','mono',400),
  ink('Footer','BOOK NOW  /  EXAMPLE.COM',textBox(9,91,83,7),4.1,'#ffe686','mono')
 ]),
 design('diagonal-agency','Diagonal agency flyer',f,[1748,2480],'#f6f5f1','Professional digital-agency flyer with diagonal black and orange shapes and three services',[
  rect('Top photo backing',[0,0,100,56],'#211d1b'),phot('Hero photo','creative-work.jpg',[35,5,65,47],{maskShape:'angled'}),
  L('rectangle','Orange diagonal',[-18,0,41,62],'#d7731e',{rotation:29}),pattern('grain','#ffa648',24,[0,0,100,56]),
  logo([7,6,13,9]),ink('Headline','DIGITAL\nMARKETING',textBox(8,24,88,29),10.7,'#ffffff','display'),
  ink('Section heading','How we help',textBox(8,62,86,11),7,'#251b16','classic'),
  ink('Service list','01   Brand strategy\n02   Content production\n03   Campaign reporting',textBox(8,74,81,16),4.3,'#503822','mono'),
  band('#d7833a'),ink('Contact','LET’S TALK  /  HELLO@EXAMPLE.COM',textBox(8,91,86,8),3.75,'#291d15','mono')
 ])
);
