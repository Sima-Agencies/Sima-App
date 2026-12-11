'use client';

import {useEffect,useId,useRef,useState,type PointerEvent} from 'react';
import {ArrowDown,ArrowUp,AudioLines,Clipboard,Copy,Crop,Download,Eraser,FlipHorizontal,FlipVertical,ImagePlus,Layers,Lock,MousePointer2,Palette,Pencil,Pipette,QrCode,Redo2,Replace,Save,Search,Shapes,Sparkles,Trash2,Type,Undo2,Unlock} from 'lucide-react';
import {WorkflowDraft} from './workflow-draft';
import {graphicCategories,graphicFormats,graphicTemplates,suggestGraphicTemplates,type GraphicCategory} from './templates';
import {bound,elementKinds,finishedStroke,imageCropDefault,layerTransform,localResizeDelta,numberIn as numbered,pointString,resizeEdges,resizedLayer,restoreGraphicLayerFeatures,toLayerPoint,type EditorDocument,type EditorLayer,type ErasedStroke,type LayerStyle,type Point,type ResizeEdge,type Tool} from './graphic-controls';
import {ArtworkElement,elementContentFor,graphicElementGroups,imageFrame,imageLayer} from './graphic-elements';
import {GraphicFill,graphicFonts,textureOptions} from './graphic-fills';
import {createQrDataUrl,removeImageBackground} from './media-tools';
import {businessDocumentLogo} from '../lib/document-layouts';

type Brand={business:string;primary:string;accent:string;logo:string};
type Props={brand:Brand;readOnly?:boolean;saved?:string;onSave?:(value:string)=>Promise<boolean>};
const limit=1_200_000;
const colours=/^#[0-9a-f]{6}$/i;
const imageData=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const safeImage=(src:string)=>imageData.test(src)||/^\/assets\/[a-z\d_-]+\.(png|jpe?g|webp)$/i.test(src);
const graphicMasks=['rectangle','circle','arch','angled'] as const;
const graphicRoles=['background','overlay','texture'] as const;
const fillColour=(v:unknown)=>typeof v==='string'&&colours.test(v)?v:undefined;
const colour=(v:unknown,fallback:string)=>typeof v==='string'&&colours.test(v)?v:fallback;

function restoreSourceType(value:EditorLayer['sourceType']):EditorLayer['sourceType']{
 if(!value||typeof value.src!=='string'||!/^\/assets\/saturday-layer-[0-9]{2}\.webp$/.test(value.src)||
    typeof value.text!=='string'||!Object.hasOwn(graphicFonts,value.font)||!fillColour(value.color))return;
 return {src:value.src,text:value.text.slice(0,700),font:value.font,fontSize:numbered(value.fontSize,1,35,6),
  color:value.color,weight:value.weight===700?700:400};
}

function matchesSourceType(layer:EditorLayer){
 const original=layer.sourceType;
 return original&&layer.text===original.text&&layer.font===original.font&&
  layer.fontSize===original.fontSize&&layer.color===original.color&&layer.weight===original.weight;
}

function restore(raw:string):EditorDocument|null{
 if(!raw||raw.length>limit)return null;
 try{
  const d=JSON.parse(raw) as EditorDocument;
  if(!d||typeof d.title!=='string'||!Array.isArray(d.layers))return null;
  return {title:d.title.slice(0,120),width:numbered(d.width,320,4096,1080),height:numbered(d.height,320,4096,1350),background:colour(d.background,'#ffffff'),transparentBackground:d.transparentBackground===true,
   layers:d.layers.slice(0,40).flatMap((l)=>{
    if(!l||!['text','rectangle','ellipse','image','path','gradient','texture',...elementKinds].includes(l.kind))return [];
    if(l.kind==='image'&&(typeof l.src!=='string'||!safeImage(l.src)))return [];
    return [{id:crypto.randomUUID(),kind:l.kind,label:String(l.label||l.kind).slice(0,80),text:String(l.text||'').slice(0,700),src:imageLayer(l.kind)&&typeof l.src==='string'&&safeImage(l.src)?l.src:'',brandSlot:l.brandSlot==='logo'?'logo':undefined,
     x:numbered(l.x,-100,100,10),y:numbered(l.y,-100,100,10),width:numbered(l.width,.25,100,55),height:numbered(l.height,.25,100,15),
     color:colour(l.color,'#242127'),fontSize:numbered(l.fontSize,1,35,6),font:Object.hasOwn(graphicFonts,l.font)?l.font:'sans',
     weight:l.weight===700?700:400,opacity:numbered(l.opacity,0,100,100),
     layerRole:l.layerRole&&graphicRoles.includes(l.layerRole)?l.layerRole:undefined,
     sourceType:l.kind==='text'?restoreSourceType(l.sourceType):undefined,textSkew:l.textSkew===undefined?undefined:numbered(l.textSkew,-20,20,0),
     fadeBottom:l.fadeBottom===undefined?undefined:numbered(l.fadeBottom,0,100,65),blendMode:l.blendMode==='overlay'?'overlay':undefined,
     maskShape:l.maskShape&&graphicMasks.includes(l.maskShape)?l.maskShape:undefined,
     imageFit:l.imageFit==='contain'||l.imageFit==='cover'?l.imageFit:undefined,secondaryColor:fillColour(l.secondaryColor),
     gradientDirection:l.gradientDirection==='across'?'across':undefined,
     gradientStart:numbered(l.gradientStart,0,100,100),gradientEnd:numbered(l.gradientEnd,0,100,100),
     texture:textureOptions.find(([value])=>value===l.texture)?.[0],...restoreGraphicLayerFeatures(l)}];
   })};
 }catch{return null;}
}

function artworkStroke(points:Point[],x:number,y:number,width:number,height:number){
 const visible=points.length===1?[points[0],points[0]]:points;
 return pointString(visible,x,y,width,height);
}
type BoardProps={
 design:EditorDocument;selected?:string;tool?:Tool;svgRef?:React.RefObject<SVGSVGElement|null>;
 onPick?:(event:PointerEvent<SVGGElement>,layer:EditorLayer)=>void;
 onResize?:(event:PointerEvent<SVGCircleElement>,layer:EditorLayer,edge:ResizeEdge)=>void;
 onBackground?:(event:PointerEvent<SVGSVGElement>)=>void;
 sketch?:{points:Point[];color:string;size:number};
 erase?:{id:string;stroke:ErasedStroke};
};
function Board({design,selected,tool='select',onPick,onResize,onBackground,svgRef,sketch,erase}:BoardProps){
 const instanceId=useId();
 const {width,height}=design;
 const controls=design.layers.find(layer=>layer.id===selected);
 const handleSize=width*.008;
 const selectionX=controls?(controls.x+controls.width/2)*width/100:0;
 const selectionY=controls?(controls.y+controls.height/2)*height/100:0;
 return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height}
  role="img" aria-label={design.title||'Untitled design'} data-graphic-tool={tool} onPointerDown={onBackground}>
  <rect width={width} height={height} fill={design.transparentBackground?'transparent':design.background}/>
  {design.layers.map((l,index)=>{
   const x=l.x*width/100,y=l.y*height/100,w=l.width*width/100,h=l.height*height/100,f=l.fontSize*width/100;
   const characters=Math.max(3,Math.floor(w/(f*.55))),clipId=`graphic-${instanceId}-${index}`,maskId=`${clipId}-erase`;
   const lines=l.text.split('\n').flatMap(line=>{
    let current='';const wrapped:string[]=[];
    for(const word of line.split(/\s+/)){if(current&&(current+' '+word).length>characters){wrapped.push(current);current='';}current+=(current?' ':'')+word;}
    return [...wrapped,current];
   }).slice(0,18);
   const sourceType=l.kind==='text'&&matchesSourceType(l)?l.sourceType:undefined;
   const fittedLines=l.sourceType?l.text.split('\n').slice(0,18):lines;
   const crop=l.crop||imageCropDefault;
   const zoom=crop.zoom/100;
   const image=imageFrame(l.kind,{x,y,width:w,height:h});
   const radius=Math.min(w,h)*(l.radius||0)/100;
   const erasures=[...l.erasures||[],...(erase?.id===l.id?[erase.stroke]:[])];
   return <g key={l.id} transform={layerTransform(l.rotation||0,!!l.flipX,!!l.flipY,x+w/2,y+h/2)} onPointerDown={onPick?event=>onPick(event,l):undefined} style={{cursor:onPick&&tool==='select'?(l.locked?'default':'move'):undefined,mixBlendMode:l.blendMode}}>
    {onPick&&tool==='select'&&<rect x={x} y={y} width={w} height={h} fill="transparent" data-editor-only="true"/>}
    {erasures.length>0&&<defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
     <rect width={width} height={height} fill="white"/>
     {erasures.map((stroke,i)=><polyline key={i} points={artworkStroke(stroke.points,x,y,w,h)} fill="none" stroke="black" strokeWidth={width*stroke.size/100} strokeLinecap="round" strokeLinejoin="round"/>)}
    </mask></defs>}
    <g opacity={l.opacity/100} mask={erasures.length?`url(#${maskId})`:undefined}>
     <GraphicFill id={clipId+'-fill'} layer={l} x={x} y={y} w={w} h={h} radius={radius}/>
     {l.kind==='rectangle'&&<rect x={x} y={y} width={w} height={h} rx={radius} fill={l.color}/>}
     {l.kind==='ellipse'&&<ellipse cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2} fill={l.color}/>}
     <ArtworkElement layer={l} box={{x,y,width:w,height:h}} showPlaceholder={!l.src}/>
     {imageLayer(l.kind)&&safeImage(l.src)&&<>
      {l.fadeBottom!==undefined&&l.fadeBottom<100&&<defs>
       <linearGradient id={clipId+'-fade-gradient'} x1="0%" x2="0%" y1="0%" y2="100%">
        <stop offset="0%" stopColor="white"/><stop offset={l.fadeBottom+'%'} stopColor="white"/><stop offset="100%" stopColor="black"/>
       </linearGradient>
       <mask id={clipId+'-fade'} maskUnits="userSpaceOnUse" x={image.x} y={image.y} width={image.width} height={image.height}>
        <rect x={image.x} y={image.y} width={image.width} height={image.height} fill={`url(#${clipId}-fade-gradient)`}/>
       </mask>
      </defs>}
      <defs><clipPath id={clipId}>
       {l.maskShape==='circle'?<ellipse cx={image.x+image.width/2} cy={image.y+image.height/2} rx={image.width/2} ry={image.height/2}/>:
        l.maskShape==='arch'?<path d={`M${image.x} ${image.y+image.height}V${image.y+image.height*.34}C${image.x} ${image.y-image.height*.1} ${image.x+image.width} ${image.y-image.height*.1} ${image.x+image.width} ${image.y+image.height*.34}V${image.y+image.height}Z`}/>:
        l.maskShape==='angled'?<polygon points={`${image.x+image.width*.11},${image.y} ${image.x+image.width},${image.y} ${image.x+image.width*.89},${image.y+image.height} ${image.x},${image.y+image.height}`}/>:
        <rect x={image.x} y={image.y} width={image.width} height={image.height} rx={radius}/>}
      </clipPath></defs>
      <image href={l.src} x={image.x-image.width*(zoom-1)*crop.x/100} y={image.y-image.height*(zoom-1)*crop.y/100}
       width={image.width*zoom} height={image.height*zoom} preserveAspectRatio={(l.imageFit==='contain'||(!l.imageFit&&(l.brandSlot==='logo'||l.label==='Business logo')))?'xMidYMid meet':'xMidYMid slice'} clipPath={`url(#${clipId})`} mask={l.fadeBottom!==undefined&&l.fadeBottom<100?`url(#${clipId}-fade)`:undefined}/>
     </>}
     {l.kind==='path'&&l.points?.length&&<polyline points={artworkStroke(l.points,x,y,w,h)} fill="none" stroke={l.color} strokeWidth={width*(l.strokeSize||.6)/100} strokeLinecap="round" strokeLinejoin="round"/>}
     {sourceType&&<image href={sourceType.src} x={x} y={y} width={w} height={h} preserveAspectRatio="none"/>}
     {l.kind==='text'&&!sourceType&&<>
      <defs><clipPath id={clipId}><rect x={x} y={y} width={w} height={Math.max(h,f*1.15*fittedLines.length)}/></clipPath></defs>
      <text x={x} y={y+f*.8} fill={l.color} fontFamily={graphicFonts[l.font][1]} fontWeight={l.weight} fontSize={f} clipPath={`url(#${clipId})`}
       transform={l.textSkew?`translate(${x} ${y}) skewY(${l.textSkew}) translate(${-x} ${-y})`:undefined}>
       {fittedLines.map((line,i)=><tspan key={i} x={x} dy={i?f*1.12:0}
        textLength={l.sourceType&&line?w:undefined} lengthAdjust={l.sourceType?'spacingAndGlyphs':undefined}>{line}</tspan>)}
      </text>
     </>}
    </g>
   </g>;
  })}
  {sketch?.points.length&&<polyline data-editor-only="true" points={artworkStroke(sketch.points,0,0,width,height)} fill="none" stroke={sketch.color} strokeWidth={width*sketch.size/100} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none"/>}
  {tool==='select'&&controls&&<g data-editor-only="true" transform={layerTransform(controls.rotation||0,false,false,selectionX,selectionY)}>
   <rect x={controls.x*width/100} y={controls.y*height/100} width={controls.width*width/100} height={controls.height*height/100}
    fill="none" vectorEffect="non-scaling-stroke" stroke="#995aff" strokeWidth="1.5" strokeDasharray={controls.locked?'4 2':undefined} pointerEvents="none"/>
   {!controls.locked&&onResize&&resizeEdges.map(edge=>{
    const cx=(controls.x+controls.width*(edge.includes('w')?0:edge.includes('e')?1:.5))*width/100;
    const cy=(controls.y+controls.height*(edge.includes('n')?0:edge.includes('s')?1:.5))*height/100;
    return <g key={edge} style={{cursor:edge+'-resize'}}>
     <circle cx={cx} cy={cy} r={handleSize*2.5} fill="transparent" onPointerDown={event=>onResize(event,controls,edge)}/>
     <circle cx={cx} cy={cy} r={handleSize} fill="white" stroke="#8246ce" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>
    </g>;
   })}
  </g>}
 </svg>;
}

async function artworkBlob(svg:SVGSVGElement) {
 const clone=svg.cloneNode(true) as SVGSVGElement;
 clone.querySelectorAll('[data-editor-only]').forEach(n=>n.remove());
 const assets=new Map<string,Promise<string>>();
 for(const image of clone.querySelectorAll('image')){
  const href=image.getAttribute('href')||'';
  if(href.startsWith('/assets/')&&safeImage(href)&&!assets.has(href)){
   assets.set(href,(async()=>{
    const response=await fetch(href);
    if(!response.ok)throw Error('One of your images could not be included.');
    const blob=await response.blob();
    return new Promise<string>((resolve,reject)=>{
     const reader=new FileReader();
     reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(Error('Image could not be embedded.'));
     reader.onerror=()=>reject(Error('Image could not be embedded.'));
     reader.readAsDataURL(blob);
    });
   })());
  }
 }
 const embeds=await Promise.all([...assets].map(async ([href,pending])=>[href,await pending] as const));
 const dataUrls=new Map(embeds);
 clone.querySelectorAll('image').forEach(image=>{
  const data=dataUrls.get(image.getAttribute('href')||'');
  if(data)image.setAttribute('href',data);
 });
 return new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'});
}

async function rasterize(blob:Blob,width:number,height:number){
 const url=URL.createObjectURL(blob);
 try{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('The canvas could not be rendered.');
  ctx.drawImage(image,0,0,width,height);
  return ctx;
 }finally{URL.revokeObjectURL(url);}
}

async function makeImage(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12_000_000)throw Error('Choose a JPG, PNG or WebP file smaller than 12 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Unable to read this image.');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/webp',.78);
  if(!imageData.test(data)||data.length>420_000)throw Error('Choose a smaller or simpler image.');
  return data;
 }finally{URL.revokeObjectURL(url);}
}
function saveFile(blob:Blob,filename:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
type NumericLayerField='x'|'y'|'width'|'height'|'opacity'|'fontSize';
const numericLayerFields:ReadonlyArray<readonly [NumericLayerField,string,number,number]>=[
 ['x','Left',0,96],['y','Top',0,96],['width','Width',2,100],['height','Height',2,100],['opacity','Opacity',0,100],['fontSize','Text size',1,35],
];
const tabs=[['Templates',Palette],['Text',Type],['Elements',Shapes],['Uploads',ImagePlus],['Background',Palette],['Layers',Layers],['AI creator',Sparkles]] as const;
type Tab=(typeof tabs)[number][0];
const libraryPhotos=[
 ['Bakery','graphic-bakery.webp'],['Ceramics','graphic-ceramics.webp'],['Garden','graphic-garden.webp'],
 ['Portrait','graphic-portrait.webp'],['Runner','graphic-runner.webp'],['Business team','business-team.jpg'],
 ['Creative work','creative-work.jpg'],['Workspace','business-workspace.jpg'],
] as const;
function brandedTemplate(template:EditorDocument,logo:string):EditorDocument{
 const result=structuredClone(template);
 if(safeImage(logo))result.layers.forEach(layer=>{if(layer.brandSlot==='logo')layer.src=logo;});
 return result;
}
const initial=()=>structuredClone(graphicTemplates[0].design);
type Gesture = {type:'move'|'resize';pointerId:number;start:Point;layer:EditorLayer;edge?:ResizeEdge} |
 {type:'pencil'|'eraser';pointerId:number;points:Point[];color:string;size:number;layer?:EditorLayer};

export function GraphicStudio({brand,readOnly=false,saved='',onSave}:Props){
 const brandLogo=businessDocumentLogo(brand);
 const [design,setDesign]=useState<EditorDocument>(()=>restore(saved)||brandedTemplate(initial(),brandLogo));
 const current=useRef(design),history=useRef<{past:EditorDocument[];future:EditorDocument[]}>({past:[],future:[]});
 const gestureBase=useRef<EditorDocument|null>(null),studio=useRef<HTMLElement>(null);
 const [historySize,setHistorySize]=useState({past:0,future:0});
 const [qrText,setQrText]=useState(''),[audio,setAudio]=useState<{url:string;name:string}|null>(null);
 const [backgroundTolerance,setBackgroundTolerance]=useState(32);
 const [elementQuery,setElementQuery]=useState('');
 useEffect(()=>()=>{if(audio)URL.revokeObjectURL(audio.url);},[audio]);
 const [activeTab,setActiveTab]=useState<Tab>('Templates'),[selected,setSelected]=useState(''),[message,setMessage]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false);
 const [category,setCategory]=useState<GraphicCategory|''>('');
 const [sizeOpen,setSizeOpen]=useState(false),[zoom,setZoom]=useState(100);
 const [tool,setTool]=useState<Tool>('select'),[cropOpen,setCropOpen]=useState(false);
 const [brushColor,setBrushColor]=useState(()=>colour(brand.primary,'#563e73')),[brushSize,setBrushSize]=useState(.6),[eraseSize,setEraseSize]=useState(2.5);
 const [strokeDraft,setStrokeDraft]=useState<Gesture|null>(null),[styleCopy,setStyleCopy]=useState<LayerStyle|null>(null);
 const svg=useRef<SVGSVGElement>(null),lastSaved=useRef(saved),upload=useRef<HTMLInputElement>(null),replaceTarget=useRef('');
 const drag=useRef<Gesture|null>(null);
 function loadDesign(next:EditorDocument){
  current.current=next;setDesign(next);
 }
 function record(previous:EditorDocument){
  history.current.past=[...history.current.past.slice(-29),previous];history.current.future=[];
  setHistorySize({past:history.current.past.length,future:history.current.future.length});
 }
 function changeDesign(next:EditorDocument,recordChange=true){
  if(readOnly||JSON.stringify(next)===JSON.stringify(current.current))return;
  if(recordChange)record(current.current);
  loadDesign(next);
 }
 function restoreHistory(direction:'undo'|'redo'){
  if(readOnly||drag.current)return;
  const {past,future}=history.current;
  const next=(direction==='undo'?past:future).pop();
  if(!next)return;
  (direction==='undo'?future:past).push(current.current);
  setHistorySize({past:past.length,future:future.length});
  loadDesign(next);
  if(!next.layers.some(l=>l.id===selected))setSelected('');
  setCropOpen(false);
 }
 useEffect(()=>{
  if(saved===lastSaved.current)return;
  const next=restore(saved);
  let active=true;
  queueMicrotask(()=>{if(!active)return;if(next){loadDesign(next);history.current={past:[],future:[]};setHistorySize({past:0,future:0});setSelected('');}lastSaved.current=saved;});
  return()=>{active=false};
 },[saved]);
 const selection=design.layers.find(l=>l.id===selected);
 const unlocked=!!selection&&!selection.locked;
 const selectedImage=!!selection&&imageLayer(selection.kind);
 const update=(patch:Partial<EditorDocument>)=>changeDesign({...current.current,...patch});
 function patchLayer(id:string,patch:Partial<EditorLayer>,allowLocked=false,recordChange=true){
  if(readOnly)return;
  const existing=current.current;
  if(!existing.layers.some(l=>l.id===id&&(allowLocked||!l.locked)))return;
  const next={...existing,layers:existing.layers.map(l=>l.id===id&&(allowLocked||!l.locked)?{...l,...patch}:l)};
  if((patch.src||patch.erasures)&&JSON.stringify(next).length>limit){setMessage('This design has reached the 1.2 MB workspace limit. Remove a layer before adding more.');return;}
  if(recordChange)changeDesign(next);
  else loadDesign(next);
 }
 function pickLayer(id:string){setSelected(id);setCropOpen(false);}
 function chooseTool(next:Tool){setTool(next);setCropOpen(false);}
 const add=(kind:EditorLayer['kind'],more:Partial<EditorLayer>={})=>{
  if(readOnly)return;
  if(current.current.layers.length>=40){setMessage('A design can contain up to 40 layers.');return;}
  const labels={image:'Image',text:'Text',ellipse:'Circle',rectangle:'Rectangle',path:'Pencil stroke',...Object.fromEntries(graphicElementGroups.flatMap<readonly [string,string]>(group=>group.items))};
  const layer:EditorLayer={id:crypto.randomUUID(),kind,label:labels[kind as keyof typeof labels]||kind,
   x:12,y:18,width:kind==='text'?76:32,height:kind==='text'?12:26,color:colour(kind==='text'?brand.primary:brand.accent,'#563e73'),
   fontSize:6,text:kind==='text'?'Add your text':'',font:'sans',weight:700,opacity:100,src:'',...more};
  const layers=[...current.current.layers];
  if(layer.layerRole){
   const level={background:0,overlay:1,texture:2};
   const i=layers.findIndex(item=>!item.layerRole||level[item.layerRole]>level[layer.layerRole!]);
   layers.splice(i===-1?layers.length:i,0,layer);
  }else layers.push(layer);
  const next={...current.current,layers};
  if(JSON.stringify(next).length>limit){setMessage('This design has reached the 1.2 MB workspace limit. Remove a large image before adding more.');return;}
  changeDesign(next);pickLayer(layer.id);setActiveTab(layer.layerRole?'Background':'Layers');setMessage('');
 };
 function removeSelection(){
  if(!unlocked||readOnly)return;
  update({layers:design.layers.filter(l=>l.id!==selection?.id)});pickLayer('');
 }
 function setColour(value:string){
  if(!colours.test(value))return;
  setBrushColor(value);
  if(tool==='select'&&selection&&selection.kind!=='image')patchLayer(selection.id,{color:value});
 }
 const move=(delta:number)=>{
  if(!selection||selection.locked||readOnly)return;
  const layers=[...design.layers],i=layers.findIndex(l=>l.id===selection.id),j=i+delta;
  if(j<0||j>=layers.length)return;
  [layers[i],layers[j]]=[layers[j],layers[i]];update({layers});
 };
 function requestImage(id=''){
  replaceTarget.current=id;
  upload.current?.click();
 }
 async function importImage(file:File,id:string){
  try{
   const src=await makeImage(file);
   if(id)patchLayer(id,{src,crop:undefined,erasures:undefined});
   else{setTool('select');if(activeTab==='Background')add('image',{label:'Background photo',src,x:0,y:0,width:100,height:100,layerRole:'background'});else add('image',{label:file.name.slice(0,80),src,width:55,height:50});}
  }catch(error){setMessage(error instanceof Error?error.message:'Image upload failed.');}
 }
 async function save(){
  if(!onSave||readOnly||busy)return;
  const value=JSON.stringify(design);if(value.length>limit){setMessage('Remove some image layers to save this design.');return;}
  setBusy(true);
  try{if(await onSave(value)){lastSaved.current=value;setMessage('Design saved to your workspace.');}else setMessage('Your design could not be saved. Try again.');}
  catch{setMessage('Your design could not be saved. Try again.');}
  finally{setBusy(false);}
 }
 async function exportDesign(format:'svg'|'png'){
  if(!svg.current)return;
  setBusy(true);
  try{
   const file=design.title.replace(/[^a-z\d]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'sima-design';
   const blob=await artworkBlob(svg.current);
   if(format==='svg'){saveFile(blob,file+'.svg');return;}
   {
    const {canvas}=await rasterize(blob,design.width,design.height);
    const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png)throw Error('The PNG could not be created.');
    saveFile(png,file+'.png');
   }
  }catch(e){setMessage(e instanceof Error?e.message:'Your design could not be exported.');}
  finally{setBusy(false);}
 }
 const suggested=suggestGraphicTemplates(query,category||undefined);
 function applyTemplate(id:string){
  const template=graphicTemplates.find(t=>t.id===id);
  if(!template)return;
  if(readOnly){loadDesign(brandedTemplate(template.design,brandLogo));setSelected('');return;}
  if(design.layers.length&&design.title!==template.design.title&&!window.confirm('Start from this template? This replaces the open design.'))return;
  changeDesign(brandedTemplate(template.design,brandLogo));setSelected('');setMessage('');
 }
 function canvasPoint(event:PointerEvent):Point|null{
  const rect=svg.current?.getBoundingClientRect();
  if(!rect?.width||!rect.height)return null;
  return [(event.clientX-rect.left)/rect.width*100,(event.clientY-rect.top)/rect.height*100];
 }
 function capture(event:PointerEvent,gesture:Gesture){
  if(drag.current||!svg.current||!event.isPrimary)return;
  event.preventDefault();studio.current?.focus({preventScroll:true});svg.current.setPointerCapture(event.pointerId);drag.current=gesture;
  gestureBase.current=('start' in gesture)?current.current:null;
  if(gesture.type==='pencil'||gesture.type==='eraser')setStrokeDraft(gesture);
 }
 function pick(event:PointerEvent<SVGGElement>,layer:EditorLayer){
  if(readOnly||!event.isPrimary)return;
  if(tool==='eraser'){
   event.stopPropagation();
   if(layer.locked){setMessage('Unlock the layer before erasing it.');return;}
   if((layer.erasures?.length||0)>=24){setMessage('This layer has 24 eraser strokes. Reset the eraser marks before drawing more.');return;}
   const point=canvasPoint(event);
   if(point){pickLayer(layer.id);capture(event,{type:'eraser',pointerId:event.pointerId,layer,points:[localPoint(point,layer)],size:eraseSize,color:brushColor});}
   return;
  }
  if(tool!=='select')return;
  event.stopPropagation();pickLayer(layer.id);
  const start=canvasPoint(event);
  if(start&&!layer.locked)capture(event,{type:'move',pointerId:event.pointerId,start,layer});
 }
 function startResize(event:PointerEvent<SVGCircleElement>,layer:EditorLayer,edge:ResizeEdge){
  if(readOnly||layer.locked)return;
  event.stopPropagation();const start=canvasPoint(event);
  if(start)capture(event,{type:'resize',pointerId:event.pointerId,start,layer,edge});
 }
 async function sample(point:Point){
  if(!svg.current)return;
  const target=selected;
  try{
   const {width,height}=design,scale=Math.min(1,1000/Math.max(width,height));
   const context=await rasterize(await artworkBlob(svg.current),Math.round(width*scale),Math.round(height*scale));
   const x=bound(Math.floor(point[0]*context.canvas.width/100),0,context.canvas.width-1);
   const y=bound(Math.floor(point[1]*context.canvas.height/100),0,context.canvas.height-1);
   const rgb=context.getImageData(x,y,1,1).data.slice(0,3);
   const hex='#'+Array.from(rgb,n=>n.toString(16).padStart(2,'0')).join('');
   setBrushColor(hex);
   if(target&&design.layers.find(l=>l.id===target)?.kind!=='image')patchLayer(target,{color:hex});
   setTool('select');setMessage('Sampled colour '+hex.toUpperCase()+'.');
  }catch{setMessage('This colour could not be sampled.');}
 }
 function backgroundPointer(event:PointerEvent<SVGSVGElement>){
  if(readOnly||!event.isPrimary)return;
  const point=canvasPoint(event);
  if(!point)return;
  if(tool==='select')pickLayer('');
  if(tool==='pencil'){
   if(design.layers.length>=40){setMessage('A design can contain up to 40 layers.');return;}
   capture(event,{type:'pencil',pointerId:event.pointerId,points:[point],color:brushColor,size:brushSize});
  }
  if(tool==='eyedropper')void sample(point);
 }
 function pointerMove(event:PointerEvent<HTMLDivElement>){
  const gesture=drag.current;
  if(!gesture||gesture.pointerId!==event.pointerId)return;
  const point=canvasPoint(event);
  if(!point)return;
  if(gesture.type==='move'||gesture.type==='resize'){
   const dx=point[0]-gesture.start[0],dy=point[1]-gesture.start[1],layer=gesture.layer;
   if(gesture.type==='resize'&&gesture.edge){
    const rotation=layer.rotation||0;
    const [localX,localY]=localResizeDelta(dx,dy,rotation,design.width,design.height);
    const resized=resizedLayer(layer,gesture.edge,localX,localY);
    const centerX=resized.x+resized.width/2-layer.x-layer.width/2,centerY=resized.y+resized.height/2-layer.y-layer.height/2;
    const [offsetX,offsetY]=localResizeDelta(centerX,centerY,-rotation,design.width,design.height);
    patchLayer(layer.id,{...resized,x:resized.x+offsetX-centerX,y:resized.y+offsetY-centerY},false,false);
   }else patchLayer(layer.id,{x:bound(layer.x+dx,0,Math.min(99,Math.max(layer.x,100-layer.width))),y:bound(layer.y+dy,0,Math.min(99,Math.max(layer.y,100-layer.height)))},false,false);
  }else if('points' in gesture){
   const inside:Point=[bound(point[0],0,100),bound(point[1],0,100)];
   const next=gesture.layer?localPoint(inside,gesture.layer):inside;
   const last=gesture.points.at(-1);
   if(last&&Math.hypot(last[0]-next[0],last[1]-next[1])<.1)return;
   const reduced=gesture.points.length>=220?gesture.points.filter((_,i)=>i%2===0):gesture.points;
   const points=[...reduced,next];
   drag.current={...gesture,points};setStrokeDraft(drag.current);
  }
 }
 function finishGesture(event:PointerEvent<HTMLDivElement>,cancel=false){
  const gesture=drag.current;
  if(!gesture||gesture.pointerId!==event.pointerId)return;
  drag.current=null;setStrokeDraft(null);
  const previous=gestureBase.current;
  gestureBase.current=null;
  if(previous){
   if(cancel)loadDesign(previous);
   else if(JSON.stringify(previous)!==JSON.stringify(current.current))record(previous);
  }
  if(cancel)return;
  if(gesture.type==='pencil')add('path',{...finishedStroke(gesture.points,gesture.size),color:gesture.color,strokeSize:gesture.size});
  if(gesture.type==='eraser'&&gesture.layer){
   patchLayer(gesture.layer.id,{erasures:[...gesture.layer.erasures||[],{size:gesture.size,points:gesture.points}]});
  }
 }
 function copyStyle(){
  if(!selection)return;
  const {color,fontSize,font,weight,opacity,strokeSize,radius}=selection;
  setStyleCopy({color,fontSize,font,weight,opacity,strokeSize,radius});
  setMessage('Style copied. Select a layer to paste it.');
 }
 function pasteStyle(){
  if(!selection||!styleCopy)return;
  patchLayer(selection.id,styleCopy);setMessage('Style applied.');
 }
 function applyAi(fields:Record<string,string>){
  const template=suggestGraphicTemplates(fields.style||query,category||undefined)[0]||suggestGraphicTemplates('',category||undefined)[0]||graphicTemplates[0];
  const next=brandedTemplate(template.design,brandLogo);
  const text=next.layers.filter(l=>l.kind==='text');
  for(const [index,key] of ['headline','body','cta'].entries()){
   if(!fields[key])continue;
   const target=text[Math.min(index+1,text.length-1)];
   if(target)target.text=fields[key].slice(0,160);
  }
  if(fields.headline)next.title=fields.headline.replace(/\s+/g,' ').slice(0,120);
  if(design.layers.length&&!window.confirm('Replace the open design with this suggested layout?'))return;
  changeDesign(next);setSelected('');setMessage('AI draft applied. Edit the text and add your own images before exporting.');
 }
 function localPoint(point:Point,layer:EditorLayer){
  const centerX=layer.x+layer.width/2,centerY=layer.y+layer.height/2;
  const [x,y]=localResizeDelta(point[0]-centerX,point[1]-centerY,layer.rotation||0,design.width,design.height);
  return toLayerPoint([centerX+x*(layer.flipX?-1:1),centerY+y*(layer.flipY?-1:1)],layer);
 }
 function duplicateSelection(){
  if(!selection)return;
  const {id:_id,...copy}=selection;void _id;
  add(copy.kind,{...copy,locked:false,x:bound(copy.x+3,0,96),y:bound(copy.y+3,0,96)});
 }
 function editorKeys(event:React.KeyboardEvent){
  if(readOnly||(event.target as HTMLElement).closest('input, textarea, select, [contenteditable=true]'))return;
  const command=event.metaKey||event.ctrlKey;
  const key=event.key.toLowerCase();
  if(command&&(key==='z'||key==='y')){
   event.preventDefault();restoreHistory(key==='y'||event.shiftKey?'redo':'undo');return;
  }
  if(command&&key==='d'&&selection){event.preventDefault();duplicateSelection();return;}
  if(key==='escape'){pickLayer('');chooseTool('select');return;}
  if(!unlocked||!selection||command)return;
  if(key==='delete'||key==='backspace'){event.preventDefault();removeSelection();return;}
  if(!key.startsWith('arrow'))return;
  event.preventDefault();
  const step=event.shiftKey?2:.35;
  patchLayer(selection.id,{
   x:bound(selection.x+(key==='arrowright'?step:key==='arrowleft'?-step:0),-100,100),
   y:bound(selection.y+(key==='arrowdown'?step:key==='arrowup'?-step:0),-100,100),
  });
 }
 async function insertQR(){
  if(!qrText.trim()||busy||readOnly)return;
  setBusy(true);
  try{
   const src=await createQrDataUrl(qrText.trim());
   const width=Math.min(25,25*design.height/design.width);
   add('image',{label:'QR code',src,width,height:width*design.width/design.height});
   setQrText('');
  }catch(error){setMessage(error instanceof Error?error.message:'Could not create the QR code.');}
  finally{setBusy(false);}
 }
 async function removeBackground(){
  if(!selection?.src||!selectedImage||!unlocked||busy||readOnly)return;
  setBusy(true);
  try{
   const src=await removeImageBackground(selection.src,backgroundTolerance);
   patchLayer(selection.id,{src});
  }catch(error){setMessage(error instanceof Error?error.message:'Could not remove the image background.');}
  finally{setBusy(false);}
 }
 const elementMatches=graphicElementGroups.map(group=>({...group,items:group.items.filter(([,label])=>(
  label+' '+group.label).toLowerCase().includes(elementQuery.trim().toLowerCase()))})).filter(group=>group.items.length);
 const photoSearch=elementQuery.trim().toLowerCase();
 const matchingPhotos=libraryPhotos.filter(([name])=>!photoSearch||'photos photography stock'.includes(photoSearch)||name.toLowerCase().includes(photoSearch));
 const browserLink='https://www.pinterest.com/search/pins/?q='+encodeURIComponent((query.trim()||'graphic design layout inspiration').slice(0,100));
 return <section ref={studio} tabIndex={-1} onKeyDown={editorKeys} className="graphic-studio" aria-label="Graphic design studio">
  <header className="graphic-toolbar">
   <div><h2>Graphic studio</h2><input aria-label="Design title" maxLength={120} value={design.title} onChange={e=>update({title:e.target.value})} disabled={readOnly}/></div>
   <div className="graphic-actions">
    <button type="button" className="btn" aria-label="Undo" title="Undo (Ctrl/⌘ Z)" disabled={readOnly||!historySize.past} onClick={()=>restoreHistory('undo')}><Undo2 size={16}/></button>
    <button type="button" className="btn" aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)" disabled={readOnly||!historySize.future} onClick={()=>restoreHistory('redo')}><Redo2 size={16}/></button>
    <button type="button" className="btn" onClick={()=>setSizeOpen(!sizeOpen)} aria-expanded={sizeOpen}>Size</button>
    {onSave&&!readOnly&&<button type="button" className="btn primary" disabled={busy} onClick={save}><Save size={15}/>Save design</button>}
    <button type="button" className="btn" disabled={busy} onClick={()=>void exportDesign('png')}><Download size={15}/>PNG</button>
    <button type="button" className="btn" disabled={busy} onClick={()=>void exportDesign('svg')}>SVG</button>
   </div>
  </header>
  {message&&<p className="graphic-status" role="status">{message}</p>}
  {sizeOpen&&<div className="graphic-size">
   <label>Canvas format<select disabled={readOnly} value={graphicFormats.find(([,w,h])=>w===design.width&&h===design.height)?.[0]||''} onChange={e=>{const size=graphicFormats.find(([name])=>name===e.target.value);if(size)update({width:size[1],height:size[2]});}}><option value="">Custom size</option>{graphicFormats.map(([label])=><option key={label}>{label}</option>)}</select></label>
   {(['width','height'] as const).map(key=><label key={key}>{key==='width'?'Width (px)':'Height (px)'}<input key={design[key]} type="number" min={320} max={4096} step={1} defaultValue={design[key]} disabled={readOnly} onBlur={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n))update({[key]:Math.round(bound(n,320,4096))});else e.target.value=String(design[key]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>)}
   <label>Background<input type="color" value={design.background} onChange={e=>update({background:e.target.value})} disabled={readOnly}/></label>
  </div>}
  <input ref={upload} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>{
   const file=event.target.files?.[0],target=replaceTarget.current;
   event.target.value='';replaceTarget.current='';
   if(file)void importImage(file,target);
  }}/>
  <div className="graphic-grid">
   <nav className="graphic-tools" aria-label="Design tools">{tabs.map(([name,Icon])=><button type="button" key={name} aria-pressed={activeTab===name} onClick={()=>setActiveTab(name)}><Icon size={19}/><span>{name}</span></button>)}</nav>
   <div className="graphic-library">
    {activeTab==='Templates'&&<>
     <h3>Templates</h3>
     <label className="graphic-search"><Search size={15}/><input value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} placeholder="Find a style or format" aria-label="Find a design template"/></label>
     <label>Design category<select value={category} onChange={event=>setCategory(event.target.value as GraphicCategory|'')}><option value="">All categories</option>{graphicCategories.map(item=><option key={item}>{item}</option>)}</select></label>
     {!query.trim()&&!category&&<section className="templates-featured"><h4>New templates</h4><p>Three editable designs with sample content.</p><div className="graphic-templates">{graphicTemplates.filter(item=>['market-harvest-box','bread-coffee-opening','local-studio-services'].includes(item.id)).map(item=><button type="button" key={item.id} onClick={()=>applyTemplate(item.id)}><div className="graphic-thumbnail"><Board design={item.design}/></div><b>{item.name}</b><small>{item.format}</small></button>)}</div></section>}
     {suggested.length===0&&<p>No templates match this search. Try a shorter search or another category.</p>}
     {!readOnly&&<button type="button" className="btn" onClick={()=>{if(!design.layers.length||window.confirm('Replace the open design with a blank canvas?')){update({layers:[],title:'Untitled design'});setSelected('');}}}>Blank canvas</button>}
     <div className="graphic-templates">{suggested.filter(item=>query.trim()||category||!['market-harvest-box','bread-coffee-opening','local-studio-services'].includes(item.id)).map(t=><button type="button" key={t.id} title={t.guidance} onClick={()=>applyTemplate(t.id)}><div className="graphic-thumbnail"><Board design={t.design}/></div><b>{t.name}</b><small>{t.format}</small></button>)}</div>
     <a className="graphic-pinterest" href={browserLink} target="_blank" rel="noreferrer">Explore references on Pinterest ↗</a>
    </>}
    {activeTab==='Text'&&<><h3>Add text</h3>{[['Headline',11,700],['Subheading',6,700],['Body copy',4,400]].map(([label,fontSize,weight])=><button type="button" className="btn" key={label} disabled={readOnly} onClick={()=>add('text',{label:String(label),text:String(label),fontSize:Number(fontSize),weight:weight===700?700:400})}>{label}</button>)}</>}
    {activeTab==='Elements'&&<>
     <h3>Elements</h3>
     <label className="graphic-search"><Search size={15}/><input value={elementQuery} onChange={event=>setElementQuery(event.target.value)} placeholder="Find an element" aria-label="Find an element"/></label>
     {elementMatches.map(group=><section className="graphic-element-group" key={group.label}>
      <h4>{group.label}</h4>
      <div>{group.items.map(([kind,label])=><button type="button" className="btn" key={kind} disabled={readOnly} onClick={()=>{
       chooseTool('select');
       const content=elementContentFor[kind as keyof typeof elementContentFor];
       const dimensions=kind==='line'||kind==='arrow'?{width:46,height:7}:kind==='chart'||kind==='sheet'||kind==='form'?{width:52,height:34}:
        kind==='mockup'?{width:30,height:53}:kind==='desktop'?{width:48,height:34}:kind==='ellipse'?{height:Math.min(100,32*design.width/design.height)}:{};
       add(kind,{...dimensions,label,elementContent:content,radius:kind==='rectangle'?12:undefined});
      }}>{label}</button>)}</div>
     </section>)}
     {matchingPhotos.length>0&&<section className="graphic-element-group">
      <h4>Photos</h4><div className="graphic-photo-library">{matchingPhotos.map(([name,file])=><button type="button" className="btn" key={file} disabled={readOnly} onClick={()=>{chooseTool('select');add('image',{label:name,src:'/assets/'+file,width:42,height:32});}}>
       <img src={'/assets/'+file} alt="" width={96} height={64} loading="lazy"/><span>{name}</span>
      </button>)}</div>
     </section>}
     {!elementMatches.length&&!matchingPhotos.length&&<p>No elements match your search.</p>}
     <section className="graphic-element-group"><h4><QrCode size={15}/> QR code</h4>
      <label>Link or text<input value={qrText} maxLength={700} disabled={readOnly} onChange={event=>setQrText(event.target.value)} placeholder="https://example.com"/></label>
      <button type="button" className="btn" disabled={readOnly||busy||!qrText.trim()} onClick={()=>void insertQR()}>Add QR code</button>
     </section>
    </>}
    {activeTab==='Uploads'&&<>
     <h3>Uploads</h3><button type="button" className="btn" disabled={readOnly} onClick={()=>requestImage()}>Upload an image</button>
     {safeImage(brandLogo)&&<button type="button" className="btn" disabled={readOnly} onClick={()=>add('image',{label:'Business logo',brandSlot:'logo',src:brandLogo,width:25,height:24})}>Add brand logo</button>}
     <p>JPG, PNG or WebP up to 12 MB.</p>
     <h4><AudioLines size={15}/> Reference audio</h4>
     <label>Choose audio<input type="file" disabled={readOnly} accept="audio/*" onChange={event=>{
      const file=event.target.files?.[0];event.target.value='';
      if(!file)return;
      if(!file.type.startsWith('audio/')||file.size>25_000_000){setMessage('Choose an audio file up to 25 MB.');return;}
      setAudio({url:URL.createObjectURL(file),name:file.name});
     }}/></label>
     {audio&&<><p>{audio.name}</p><audio src={audio.url} controls preload="metadata"/><button type="button" className="btn" onClick={()=>setAudio(null)}>Remove audio</button></>}
     <p>Audio plays in this editor session. It is excluded from PNG and SVG exports.</p>
    </>}
    {activeTab==='Background'&&<>
     <h3>Background</h3>
     <label className="check-label"><input type="checkbox" checked={Boolean(design.transparentBackground)} disabled={readOnly} onChange={event=>update({transparentBackground:event.target.checked})}/> Transparent canvas base</label>

     <label>Canvas colour<input type="color" value={design.background} onChange={event=>update({background:event.target.value,transparentBackground:false})} disabled={readOnly}/></label>
     <div className="graphic-colour-swatches">{Array.from(new Set(['#ffffff','#f1ece3','#241c2d',colour(brand.primary,'#70558e'),colour(brand.accent,'#d6fa28')])).map(value=><button type="button" key={value} title={value} aria-label={'Use background colour '+value} aria-pressed={design.background===value} style={{background:value}} disabled={readOnly} onClick={()=>update({background:value,transparentBackground:false})}/>)}</div>
     <div className="graphic-actions">
      <button type="button" className="btn" disabled={readOnly} onClick={()=>requestImage()}>Upload full background</button>
      <button type="button" className="btn" disabled={readOnly} onClick={()=>add('gradient',{label:'Background filter',layerRole:'overlay',x:0,y:0,width:100,height:100,color:'#1c1234',gradientStart:12,gradientEnd:86})}>Add colour filter</button>
     </div>
     <label>Use a stock photo<select aria-label="Use a stock photo as background" disabled={readOnly} value="" onChange={event=>{if(event.target.value)add('image',{label:'Background photo',src:'/assets/'+event.target.value,layerRole:'background',x:0,y:0,width:100,height:100});}}>
      <option value="">Choose a photo</option>{libraryPhotos.map(([name,file])=><option key={file} value={file}>{name}</option>)}
     </select></label>
     <label>Add texture<select aria-label="Add background texture" disabled={readOnly} value="" onChange={event=>{const texture=textureOptions.find(([value])=>value===event.target.value);if(texture)add('texture',{label:texture[1],texture:texture[0],layerRole:'texture',x:0,y:0,width:100,height:100,color:'#ffffff',opacity:28});}}>
      <option value="">Choose a pattern</option>{textureOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}
     </select></label>
     {design.layers.some(layer=>layer.layerRole)&&<ol className="graphic-layers">{design.layers.filter(layer=>layer.layerRole).map(layer=><li key={layer.id}><button type="button" aria-pressed={selected===layer.id} onClick={()=>{chooseTool('select');pickLayer(layer.id);}}>{layer.label}</button></li>)}</ol>}

    </>}
    {activeTab==='Layers'&&<><h3>Layers</h3>{!design.layers.length&&<p>Add text, shapes or an image to start.</p>}<ol className="graphic-layers">{[...design.layers].reverse().map(l=><li key={l.id}><button type="button" aria-pressed={selected===l.id} onClick={()=>{chooseTool('select');pickLayer(l.id);}}>{l.label}{l.locked?' · locked':''}</button></li>)}</ol>
     {selection&&<fieldset disabled={readOnly||selection.locked} className="graphic-layer-settings">
      <div className="graphic-actions"><button type="button" className="btn" aria-label="Bring forward" onClick={()=>move(1)}><ArrowUp size={15}/></button><button type="button" className="btn" aria-label="Send backward" onClick={()=>move(-1)}><ArrowDown size={15}/></button><button type="button" className="btn" aria-label="Duplicate layer" onClick={duplicateSelection}><Copy size={15}/></button><button type="button" className="btn" onClick={removeSelection}>Delete</button></div>
      {selection.kind==='text'&&<><label>Text<textarea rows={3} maxLength={700} value={selection.text} onChange={e=>patchLayer(selection.id,{text:e.target.value})}/></label><div className="graphic-layer-grid"><label>Typeface<select value={selection.font} onChange={e=>patchLayer(selection.id,{font:e.target.value as EditorLayer['font']})}>{Object.entries(graphicFonts).map(([value,[label]])=><option key={value} value={value}>{label}</option>)}</select></label><label>Weight<select value={selection.weight} onChange={e=>patchLayer(selection.id,{weight:e.target.value==='700'?700:400})}><option value={400}>Regular</option><option value={700}>Bold</option></select></label></div></>}
      <div className="graphic-layer-grid">{numericLayerFields.filter(([field])=>field!=='fontSize'||selection.kind==='text').map(([key,label,min,max])=><label key={key}>{label} (%)<input key={selection.id+key+selection[key]} type="number" min={min} max={max} step="0.1" defaultValue={Math.round(Number(selection[key])*10)/10} onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber))patchLayer(selection.id,{[key]:bound(e.target.valueAsNumber,min,max)});else e.target.value=String(selection[key]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>)}</div>
      {['chart','sheet','form'].includes(selection.kind)&&<label>{selection.kind==='chart'?'One label,number per line':selection.kind==='sheet'?'One comma-separated row per line':'One field name per line'}
       <textarea rows={5} maxLength={1000} value={selection.elementContent??elementContentFor[selection.kind as keyof typeof elementContentFor]} onChange={event=>patchLayer(selection.id,{elementContent:event.target.value})}/>
      </label>}
      {selection.kind==='text'&&selection.sourceType&&<><p className="muted">Original Photoshop lettering is preserved until you edit this text or change its style. Edited lettering uses the selected font if installed, or its closest available fallback.</p>
       <button type="button" className="btn" onClick={()=>{const original=selection.sourceType;if(original)patchLayer(selection.id,{text:original.text,font:original.font,fontSize:original.fontSize,color:original.color,weight:original.weight});}}>Restore original lettering</button></>}
      {selectedImage&&<label>Blend mode<select value={selection.blendMode||'normal'} onChange={event=>patchLayer(selection.id,{blendMode:event.target.value==='overlay'?'overlay':undefined})}><option value="normal">Normal</option><option value="overlay">Overlay</option></select></label>}
      {selectedImage&&selection.fadeBottom!==undefined&&<label>Portrait fade starts at {selection.fadeBottom}%<input type="range" min="0" max="100" value={selection.fadeBottom} onChange={event=>patchLayer(selection.id,{fadeBottom:Number(event.target.value)})}/></label>}
      {selection.kind!=='image'&&<label>Colour<input type="color" value={selection.color} onChange={e=>patchLayer(selection.id,{color:e.target.value})}/></label>}
     </fieldset>}
    </>}
    {activeTab==='AI creator'&&<><h3>AI creator</h3><p>Describe the audience, format and style. SIMA AI drafts wording and suggests a layout from the templates.</p>{readOnly?<p>AI drafting is available in an editable workspace.</p>:<WorkflowDraft kind="graphic" readOnly={readOnly} context={JSON.stringify({business:brand.business,preferredFormat:design.width+' × '+design.height,templateStyles:graphicTemplates.map(t=>t.name)})} onUse={applyAi}/>}</>}
   </div>
   <div className="graphic-stage" onPointerMove={pointerMove} onPointerUp={finishGesture} onPointerCancel={e=>finishGesture(e,true)} onLostPointerCapture={e=>finishGesture(e,true)}>
    <div className="graphic-stage-scroll"><div className="graphic-artboard" style={{width:zoom+'%',maxWidth:Math.round(600*zoom/100)+'px',aspectRatio:design.width+'/'+design.height}}>
     <Board svgRef={svg} design={design} selected={selected} tool={tool}
      onPick={readOnly?undefined:pick} onResize={readOnly?undefined:startResize} onBackground={readOnly?undefined:backgroundPointer}
      sketch={strokeDraft?.type==='pencil'?strokeDraft:undefined}
      erase={strokeDraft?.type==='eraser'&&strokeDraft.layer?{id:strokeDraft.layer.id,stroke:strokeDraft}:undefined}/>
    </div></div>
    <footer><span>{design.width} × {design.height} px</span><label>Zoom <input type="range" min={50} max={150} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></footer>
   </div>
   {!readOnly&&<aside className="graphic-right-tools" aria-label="Canvas and layer tools">
    <div className="graphic-right-toolstrip">
     {([
      ['select','Select / move',MousePointer2],['pencil','Pencil',Pencil],['eraser','Eraser',Eraser],['eyedropper','Eyedropper',Pipette],
     ] as const).map(([value,label,Icon])=><button key={value} type="button" title={label} aria-pressed={tool===value} onClick={()=>chooseTool(value)}><Icon size={17}/><span>{label}</span></button>)}
     <button type="button" title="Crop image" disabled={!unlocked||!selectedImage||!selection?.src} aria-expanded={cropOpen} onClick={()=>{setTool('select');setCropOpen(open=>!open);}}><Crop size={17}/><span>Crop</span></button>
     <button type="button" title="Replace image" disabled={!unlocked||!selectedImage} onClick={()=>{if(selection)requestImage(selection.id);}}><Replace size={17}/><span>Replace</span></button>
     <button type="button" title="Copy layer style" disabled={!selection} onClick={copyStyle}><Copy size={17}/><span>Copy style</span></button>
     <button type="button" title="Paste layer style" disabled={!unlocked||!styleCopy} onClick={pasteStyle}><Clipboard size={17}/><span>Paste style</span></button>
     <button type="button" title="Add a shape" onClick={()=>{chooseTool('select');setActiveTab('Elements');}}><Shapes size={17}/><span>Shape</span></button>
     <button type="button" title="Add an image" onClick={()=>requestImage()}><ImagePlus size={17}/><span>Image</span></button>
     <button type="button" title={selection?.locked?'Unlock layer':'Lock layer'} disabled={!selection} aria-pressed={Boolean(selection?.locked)} onClick={()=>{if(selection){patchLayer(selection.id,{locked:!selection.locked},true);setCropOpen(false);}}}>{selection?.locked?<Lock size={17}/>:<Unlock size={17}/>}<span>{selection?.locked?'Unlock':'Lock'}</span></button>
     <button type="button" title="Flip horizontally" disabled={!unlocked} aria-pressed={!!selection?.flipX} onClick={()=>{if(selection)patchLayer(selection.id,{flipX:!selection.flipX});}}><FlipHorizontal size={17}/><span>Flip X</span></button>
     <button type="button" title="Flip vertically" disabled={!unlocked} aria-pressed={!!selection?.flipY} onClick={()=>{if(selection)patchLayer(selection.id,{flipY:!selection.flipY});}}><FlipVertical size={17}/><span>Flip Y</span></button>
     <button type="button" title="Delete layer" disabled={!unlocked} onClick={removeSelection}><Trash2 size={17}/><span>Delete</span></button>
    </div>
    <div className="graphic-right-settings">
     <label>Colour<input type="color" aria-label="Tool or layer colour" disabled={tool==='select'&&Boolean(selection?.locked)} value={tool==='select'&&selection&&selection.kind!=='image'?selection.color:brushColor} onChange={e=>setColour(e.target.value)}/></label>
     {selection?.kind==='text'&&<label>Font size (%)<input key={selection.id+selection.fontSize} type="number" min={1} max={35} step=".1" defaultValue={selection.fontSize} disabled={!unlocked}
       onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber))patchLayer(selection.id,{fontSize:bound(e.target.valueAsNumber,1,35)});else e.target.value=String(selection.fontSize);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>}
     {selection&&<label>Rotate (°)<input key={selection.id+':rotate:'+(selection.rotation||0)} type="number" min={-180} max={180} step={1} defaultValue={selection.rotation||0} disabled={!unlocked} onBlur={event=>{if(Number.isFinite(event.target.valueAsNumber))patchLayer(selection.id,{rotation:bound(event.target.valueAsNumber,-180,180)});}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>}
     {selection&&(selection.kind==='rectangle'||selectedImage)&&<label>Corner radius (%)<input key={selection.id+':radius:'+(selection.radius||0)} type="number" min={0} max={50} step={1} defaultValue={selection.radius||0} disabled={!unlocked} onBlur={event=>{if(Number.isFinite(event.target.valueAsNumber))patchLayer(selection.id,{radius:bound(event.target.valueAsNumber,0,50)});}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();}}/></label>}
     {selection&&selectedImage&&<label>Photo frame<select aria-label="Photo frame shape" disabled={!unlocked} value={selection.maskShape||'rectangle'} onChange={event=>patchLayer(selection.id,{maskShape:event.target.value as EditorLayer['maskShape']})}>{graphicMasks.map(mask=><option key={mask} value={mask}>{mask}</option>)}</select></label>}
     {selection&&selectedImage&&<label>Image fit<select disabled={!unlocked} value={selection.imageFit||(selection.brandSlot?'contain':'cover')} onChange={event=>patchLayer(selection.id,{imageFit:event.target.value as EditorLayer['imageFit']})}><option value="cover">Fill the frame</option><option value="contain">Show whole image</option></select></label>}
     {selection?.kind==='gradient'&&<fieldset className="graphic-crop" disabled={!unlocked}>
      <legend>Colour filter</legend><label>End colour<input type="color" value={selection.secondaryColor||selection.color} onChange={event=>patchLayer(selection.id,{secondaryColor:event.target.value})}/></label>
      <label>Direction<select value={selection.gradientDirection||'down'} onChange={event=>patchLayer(selection.id,{gradientDirection:event.target.value as EditorLayer['gradientDirection']})}><option value="down">Top to bottom</option><option value="across">Left to right</option></select></label>
      {(['gradientStart','gradientEnd'] as const).map((key,i)=><label key={key}>{i===0?'Start opacity':'End opacity'}<input type="range" min="0" max="100" value={selection[key]??100} onChange={event=>patchLayer(selection.id,{[key]:Number(event.target.value)})}/></label>)}
     </fieldset>}
     {selection?.kind==='texture'&&<label>Texture<select disabled={!unlocked} value={selection.texture||'grain'} onChange={event=>patchLayer(selection.id,{texture:textureOptions.find(([value])=>value===event.target.value)?.[0]})}>{textureOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
     {selection&&<label>Layer opacity<input type="range" min="0" max="100" value={selection.opacity} disabled={!unlocked} onChange={event=>patchLayer(selection.id,{opacity:Number(event.target.value)})}/></label>}
     {selection?.src&&selectedImage&&<details className="graphic-bg-removal"><summary>Remove background</summary><label>Tolerance<input type="range" min={10} max={70} value={backgroundTolerance} onChange={event=>setBackgroundTolerance(Number(event.target.value))}/></label><button type="button" className="btn" disabled={busy||!unlocked} onClick={()=>void removeBackground()}>Remove background</button><p>Works best with an edge-connected, even background.</p></details>}
     {tool==='pencil'&&<label>Stroke size<input type="range" min=".2" max="4" step=".1" value={brushSize} onChange={e=>setBrushSize(Number(e.target.value))}/></label>}
     {tool==='eraser'&&<label>Eraser size<input type="range" min=".5" max="12" step=".1" value={eraseSize} onChange={e=>setEraseSize(Number(e.target.value))}/></label>}
     {unlocked&&Boolean(selection?.erasures?.length)&&<button type="button" className="btn" onClick={()=>{if(selection)patchLayer(selection.id,{erasures:[]});}}>Reset eraser marks</button>}
     {cropOpen&&unlocked&&selectedImage&&selection&&<fieldset className="graphic-crop">
      <legend>Image crop</legend>
      {([['zoom','Zoom',100,400],['x','Horizontal',0,100],['y','Vertical',0,100]] as const).map(([key,label,min,max])=><label key={key}>{label}<input type="range" min={min} max={max} value={(selection.crop||imageCropDefault)[key]} onChange={e=>patchLayer(selection.id,{crop:{...selection.crop||imageCropDefault,[key]:Number(e.target.value)}})}/></label>)}
      <div className="graphic-actions"><button type="button" className="btn" onClick={()=>patchLayer(selection.id,{crop:undefined})}>Reset</button><button type="button" className="btn" onClick={()=>setCropOpen(false)}>Done</button></div>
     </fieldset>}
    </div>
   </aside>}
  </div>
 </section>;
}
