import type {GraphicLayer,GraphicTemplate} from './templates';

type Frame=[x:number,y:number,width:number,height:number];
type Font=GraphicLayer['font'];
const canvas=2000;
function layer(id:string,label:string,kind:GraphicLayer['kind'],[x,y,width,height]:Frame,more:Partial<GraphicLayer>):GraphicLayer {
 return {id,label,kind,x:x/20,y:y/20,width:width/20,height:height/20,
  color:'#ffffff',text:'',font:'montserrat',fontSize:2,weight:700,opacity:100,src:'',...more};
}
function asset(index:number){return '/assets/saturday-layer-'+String(index).padStart(2,'0')+'.webp';}
function image(id:string,label:string,index:number,frame:Frame,more:Partial<GraphicLayer>={}){
 return layer(id,label,'image',frame,{src:asset(index),...more});
}
function type(label:string,index:number,frame:Frame,text:string,font:Font,size:number,options:Partial<GraphicLayer>={}){
 const appearance={src:asset(index),text,font,fontSize:size,color:options.color||'#ffffff',weight:options.weight||700 as const};
 return layer('type-'+index,label,'text',frame,{...appearance,src:'',sourceType:appearance,...options});
}

export const saturdayTemplate:GraphicTemplate={
 id:'saturday-after-work-psd',
 name:'Saturday After Work',
 category:'Flyers & posters',
 format:'Square post · 2000 × 2000',
 tags:'saturday after work nightlife music event club grain green glow psd',
 guidance:'Replace the portrait, edit any line of copy, or restyle the original Photoshop glow and grain layers.',
 design:{title:'Saturday After Work',width:canvas,height:canvas,background:'#343e00',layers:[
  image('vignette','Background vignette',2,[0,0,2000,2000],{layerRole:'background'}),
  image('halo','Lime spotlight',3,[0,0,2000,2000],{layerRole:'background'}),
  image('upper-halo','Upper glow',4,[2,0,1796,1400],{layerRole:'background'}),
  type('Saturday headline',5,[119,227,1803,580],'SATURDAY','longshot',29,{textSkew:-4}),
  type('Saturday shadow',6,[59,733,1803,580],'SATURDAY','longshot',29,{color:'#2b3300',textSkew:-4}),
  layer('portrait','Replaceable host portrait','image',[399,77,1455,1805],{
   src:'/assets/saturday-host.webp',imageFit:'contain',fadeBottom:65,
  }),
  type('Presented by',8,[1257,162,620,77],'YOUR CLUB PRESENTS','montserrat',2.5,{textSkew:-4}),
  type('Venue and website',9,[422,1892,1222,27],'YOUR ADDRESS HERE IN THIS LINE - WWW.YOURWEBSITE.COM','montserrat',1.65,{weight:400}),
  type('Event label',10,[1762,1896,139,27],'EVENTS','montserrat',1.85),
  type('Age requirement',11,[1778,1835,96,46],'+18','montserrat',3.1),
  image('footer-band','Footer capsule',12,[484,1804,1093,66]),
  type('Footer highlights',13,[556,1820,941,31],'MUSIC - HOOKAH - PARKING','hanson',2.25),
  type('RSVP second line',14,[145,1882,140,37],'ONLY','montserrat',2.45),
  type('RSVP first line',15,[148,1835,139,38],'RSVP','montserrat',2.55),
  type('Right details line one',16,[1660,1619,263,25],'SATURDAY','hanson',1.8),
  type('Right details line two',17,[1577,1660,343,26],'NIGHT PARTY','hanson',1.8),
  type('Right details line three',18,[1517,1703,402,26],'HOOKAH PARTY','hanson',1.8),
  type('Artist names',19,[81,1670,399,59],'AMET MUSIC\nGRAPHIC MUSIC','hanson',1.65),
  type('Artist label',20,[84,1618,259,26],'SOUND BY','hanson',1.8),
  type('Logo placeholder first line',21,[87,79,145,37],'LOGO','montserrat',2.45),
  type('Logo placeholder second line',22,[91,136,137,35],'HERE','montserrat',2.4),
  type('After work signature',23,[572,1343,895,371],'After work','millanova',17),
  layer('grain','Photoshop grain overlay','image',[0,0,2000,2000],{src:'/assets/saturday-grain.webp',layerRole:'texture',blendMode:'overlay',opacity:90}),
 ]},
};
