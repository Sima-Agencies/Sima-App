'use client';

import {useEffect,useId,useRef,useState,type PointerEvent} from 'react';
import {ArrowDown,ArrowUp,Clipboard,Copy,Crop,Download,Eraser,ImagePlus,Layers,Lock,MousePointer2,Palette,Pencil,Pipette,Replace,Save,Search,Shapes,Sparkles,Trash2,Type,Unlock} from 'lucide-react';
import {WorkflowDraft} from './workflow-draft';
import {graphicCategories,graphicFormats,graphicTemplates,suggestGraphicTemplates,type GraphicCategory} from './templates';
import {bound,finishedStroke,imageCropDefault,numberIn as numbered,pointString,resizeEdges,resizedLayer,restoreGraphicLayerFeatures,toLayerPoint,type EditorDocument,type EditorLayer,type ErasedStroke,type LayerStyle,type Point,type ResizeEdge,type Tool} from './graphic-controls';

type Brand={business:string;primary:string;accent:string;logo:string};
type Props={brand:Brand;readOnly?:boolean;saved?:string;onSave?:(value:string)=>Promise<boolean>};
const limit=1_200_000;
const colours=/^#[0-9a-f]{6}$/i;
const imageData=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const safeImage=(src:string)=>imageData.test(src)||/^\/assets\/[a-z\d_-]+\.(png|jpe?g|webp)$/i.test(src);
const fonts={display:'Impact, Arial Black, sans-serif',sans:'DM Sans, Arial, sans-serif',serif:'Georgia, serif'};
const colour=(v:unknown,fallback:string)=>typeof v==='string'&&colours.test(v)?v:fallback;

function restore(raw:string):EditorDocument|null{
 if(!raw||raw.length>limit)return null;
 try{
  const d=JSON.parse(raw) as EditorDocument;
  if(!d||typeof d.title!=='string'||!Array.isArray(d.layers))return null;
  return {title:d.title.slice(0,120),width:numbered(d.width,320,4096,1080),height:numbered(d.height,320,4096,1350),background:colour(d.background,'#ffffff'),
   layers:d.layers.slice(0,40).flatMap((l)=>{
    if(!l||!['text','rectangle','ellipse','image','path'].includes(l.kind))return [];
    if(l.kind==='image'&&(typeof l.src!=='string'||!safeImage(l.src)))return [];
    return [{id:crypto.randomUUID(),kind:l.kind,label:String(l.label||l.kind).slice(0,80),text:String(l.text||'').slice(0,700),src:l.kind==='image'?l.src:'',
     x:numbered(l.x,0,99,10),y:numbered(l.y,0,99,10),width:numbered(l.width,.25,100,55),height:numbered(l.height,.25,100,15),
     color:colour(l.color,'#242127'),fontSize:numbered(l.fontSize,1,35,6),font:Object.hasOwn(fonts,l.font)?l.font:'sans',
     weight:l.weight===700?700:400,opacity:numbered(l.opacity,0,100,100),...restoreGraphicLayerFeatures(l)}];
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
 return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height}
  role="img" aria-label={design.title||'Untitled design'} data-graphic-tool={tool} onPointerDown={onBackground}>
  <rect width={width} height={height} fill={design.background}/>
  {design.layers.map((l,index)=>{
   const x=l.x*width/100,y=l.y*height/100,w=l.width*width/100,h=l.height*height/100,f=l.fontSize*width/100;
   const characters=Math.max(3,Math.floor(w/(f*.55))),clipId=`graphic-${instanceId}-${index}`,maskId=`${clipId}-erase`;
   const lines=l.text.split('\n').flatMap(line=>{
    let current='';const wrapped:string[]=[];
    for(const word of line.split(/\s+/)){if(current&&(current+' '+word).length>characters){wrapped.push(current);current='';}current+=(current?' ':'')+word;}
    return [...wrapped,current];
   }).slice(0,18);
   const crop=l.crop||imageCropDefault;
   const zoom=crop.zoom/100;
   const erasures=[...l.erasures||[],...(erase?.id===l.id?[erase.stroke]:[])];
   return <g key={l.id} onPointerDown={onPick?event=>onPick(event,l):undefined} style={onPick&&tool==='select'?{cursor:l.locked?'default':'move'}:undefined}>
    {onPick&&tool==='select'&&<rect x={x} y={y} width={w} height={h} fill="transparent" data-editor-only="true"/>}
    {erasures.length>0&&<defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
     <rect width={width} height={height} fill="white"/>
     {erasures.map((stroke,i)=><polyline key={i} points={artworkStroke(stroke.points,x,y,w,h)} fill="none" stroke="black" strokeWidth={width*stroke.size/100} strokeLinecap="round" strokeLinejoin="round"/>)}
    </mask></defs>}
    <g opacity={l.opacity/100} mask={erasures.length?`url(#${maskId})`:undefined}>
     {l.kind==='rectangle'&&<rect x={x} y={y} width={w} height={h} fill={l.color}/>}
     {l.kind==='ellipse'&&<ellipse cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2} fill={l.color}/>}
     {l.kind==='image'&&safeImage(l.src)&&<>
      <defs><clipPath id={clipId}><rect x={x} y={y} width={w} height={h}/></clipPath></defs>
      <image href={l.src} x={x-w*(zoom-1)*crop.x/100} y={y-h*(zoom-1)*crop.y/100} width={w*zoom} height={h*zoom} preserveAspectRatio={l.label==='Business logo'?'xMidYMid meet':'xMidYMid slice'} clipPath={`url(#${clipId})`}/>
     </>}
     {l.kind==='path'&&l.points?.length&&<polyline points={artworkStroke(l.points,x,y,w,h)} fill="none" stroke={l.color} strokeWidth={width*(l.strokeSize||.6)/100} strokeLinecap="round" strokeLinejoin="round"/>}
     {l.kind==='text'&&<>
      <defs><clipPath id={clipId}><rect x={x} y={y} width={w} height={Math.max(h,f*1.15*lines.length)}/></clipPath></defs>
      <text x={x} y={y+f*.8} fill={l.color} fontFamily={fonts[l.font]} fontWeight={l.weight} fontSize={f} clipPath={`url(#${clipId})`}>
       {lines.map((line,i)=><tspan key={i} x={x} dy={i?f*1.12:0}>{line}</tspan>)}
      </text>
     </>}
    </g>
   </g>;
  })}
  {sketch?.points.length&&<polyline data-editor-only="true" points={artworkStroke(sketch.points,0,0,width,height)} fill="none" stroke={sketch.color} strokeWidth={width*sketch.size/100} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none"/>}
  {tool==='select'&&controls&&<g data-editor-only="true">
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
 for(const image of clone.querySelectorAll('image')){
  const href=image.getAttribute('href')||'';
  if(href.startsWith('/assets/')){
   const response=await fetch(href);if(!response.ok)throw Error('One of your images could not be included.');
   const blob=await response.blob();
   image.setAttribute('href',await makeImage(new File([blob],'asset',{type:blob.type})));
  }
 }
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
const tabs=[['Templates',Palette],['Text',Type],['Elements',Shapes],['Uploads',ImagePlus],['Layers',Layers],['AI creator',Sparkles]] as const;
type Tab=(typeof tabs)[number][0];
const initial=()=>structuredClone(graphicTemplates[0].design);
type Gesture = {type:'move'|'resize';pointerId:number;start:Point;layer:EditorLayer;edge?:ResizeEdge} |
 {type:'pencil'|'eraser';pointerId:number;points:Point[];color:string;size:number;layer?:EditorLayer};

export function GraphicStudio({brand,readOnly=false,saved='',onSave}:Props){
 const [design,setDesign]=useState<EditorDocument>(()=>restore(saved)||initial());
 const [activeTab,setActiveTab]=useState<Tab>('Templates'),[selected,setSelected]=useState(''),[message,setMessage]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false);
 const [category,setCategory]=useState<GraphicCategory|''>('');
 const [sizeOpen,setSizeOpen]=useState(false),[zoom,setZoom]=useState(100);
 const [tool,setTool]=useState<Tool>('select'),[cropOpen,setCropOpen]=useState(false);
 const [brushColor,setBrushColor]=useState(()=>colour(brand.primary,'#563e73')),[brushSize,setBrushSize]=useState(.6),[eraseSize,setEraseSize]=useState(2.5);
 const [strokeDraft,setStrokeDraft]=useState<Gesture|null>(null),[styleCopy,setStyleCopy]=useState<LayerStyle|null>(null);
 const svg=useRef<SVGSVGElement>(null),lastSaved=useRef(saved),upload=useRef<HTMLInputElement>(null),replaceTarget=useRef('');
 const drag=useRef<Gesture|null>(null);
 useEffect(()=>{if(saved!==lastSaved.current){const next=restore(saved);if(next){setDesign(next);setSelected('');}lastSaved.current=saved;}},[saved]);
 const selection=design.layers.find(l=>l.id===selected);
 const unlocked=!!selection&&!selection.locked;
 const update=(patch:Partial<EditorDocument>)=>{if(!readOnly)setDesign(d=>({...d,...patch}));};
 function patchLayer(id:string,patch:Partial<EditorLayer>,allowLocked=false){
  if(readOnly)return;
  if(!design.layers.some(l=>l.id===id&&(allowLocked||!l.locked)))return;
  if(patch.src||patch.erasures){
   const candidate={...design,layers:design.layers.map(l=>l.id===id?{...l,...patch}:l)};
   if(JSON.stringify(candidate).length>limit){setMessage('This design has reached the 1.2 MB workspace limit. Remove a layer before adding more.');return;}
  }
  setDesign(d=>({...d,layers:d.layers.map(l=>l.id===id&&(allowLocked||!l.locked)?{...l,...patch}:l)}));
 }
 function pickLayer(id:string){setSelected(id);setCropOpen(false);}
 function chooseTool(next:Tool){setTool(next);setCropOpen(false);}
 const add=(kind:EditorLayer['kind'],more:Partial<EditorLayer>={})=>{
  if(readOnly)return;
  if(design.layers.length>=40){setMessage('A design can contain up to 40 layers.');return;}
  const labels={image:'Image',text:'Text',ellipse:'Circle',rectangle:'Rectangle',path:'Pencil stroke'};
  const layer:EditorLayer={id:crypto.randomUUID(),kind,label:labels[kind],
   x:12,y:18,width:kind==='text'?76:32,height:kind==='text'?12:26,color:colour(kind==='text'?brand.primary:brand.accent,'#563e73'),
   fontSize:6,text:kind==='text'?'Add your text':'',font:'sans',weight:700,opacity:100,src:'',...more};
  const next={...design,layers:[...design.layers,layer]};
  if(JSON.stringify(next).length>limit){setMessage('This design has reached the 1.2 MB workspace limit. Remove a large image before adding more.');return;}
  setDesign(next);pickLayer(layer.id);setActiveTab('Layers');setMessage('');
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
   else{setTool('select');add('image',{label:file.name.slice(0,80),src,width:55,height:50});}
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
 function useTemplate(id:string){
  const template=graphicTemplates.find(t=>t.id===id);
  if(!template||readOnly)return;
  if(design.layers.length&&design.title!==template.design.title&&!window.confirm('Start from this template? This replaces the open design.'))return;
  const next=structuredClone(template.design);setDesign(next);setSelected('');setMessage('');
 }
 function canvasPoint(event:PointerEvent):Point|null{
  const rect=svg.current?.getBoundingClientRect();
  if(!rect?.width||!rect.height)return null;
  return [(event.clientX-rect.left)/rect.width*100,(event.clientY-rect.top)/rect.height*100];
 }
 function capture(event:PointerEvent,gesture:Gesture){
  if(drag.current||!svg.current||!event.isPrimary)return;
  event.preventDefault();svg.current.setPointerCapture(event.pointerId);drag.current=gesture;
  if(gesture.type==='pencil'||gesture.type==='eraser')setStrokeDraft(gesture);
 }
 function pick(event:PointerEvent<SVGGElement>,layer:EditorLayer){
  if(readOnly||!event.isPrimary)return;
  if(tool==='eraser'){
   event.stopPropagation();
   if(layer.locked){setMessage('Unlock the layer before erasing it.');return;}
   if((layer.erasures?.length||0)>=24){setMessage('This layer has 24 eraser strokes. Reset the eraser marks before drawing more.');return;}
   const point=canvasPoint(event);
   if(point){pickLayer(layer.id);capture(event,{type:'eraser',pointerId:event.pointerId,layer,points:[toLayerPoint(point,layer)],size:eraseSize,color:brushColor});}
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
   if(gesture.type==='resize'&&gesture.edge)patchLayer(layer.id,resizedLayer(layer,gesture.edge,dx,dy));
   else patchLayer(layer.id,{x:bound(layer.x+dx,0,Math.min(99,Math.max(layer.x,100-layer.width))),y:bound(layer.y+dy,0,Math.min(99,Math.max(layer.y,100-layer.height)))});
  }else if('points' in gesture){
   const inside:Point=[bound(point[0],0,100),bound(point[1],0,100)];
   const next=gesture.layer?toLayerPoint(inside,gesture.layer):inside;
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
  if(cancel)return;
  if(gesture.type==='pencil')add('path',{...finishedStroke(gesture.points,gesture.size),color:gesture.color,strokeSize:gesture.size});
  if(gesture.type==='eraser'&&gesture.layer){
   patchLayer(gesture.layer.id,{erasures:[...gesture.layer.erasures||[],{size:gesture.size,points:gesture.points}]});
  }
 }
 function copyStyle(){
  if(!selection)return;
  const {color,fontSize,font,weight,opacity,strokeSize}=selection;
  setStyleCopy({color,fontSize,font,weight,opacity,strokeSize});
  setMessage('Style copied. Select a layer to paste it.');
 }
 function pasteStyle(){
  if(!selection||!styleCopy)return;
  patchLayer(selection.id,styleCopy);setMessage('Style applied.');
 }
 function applyAi(fields:Record<string,string>){
  const template=suggestGraphicTemplates(fields.style||query,category||undefined)[0]||suggestGraphicTemplates('',category||undefined)[0]||graphicTemplates[0];
  const next=structuredClone(template.design);
  const text=next.layers.filter(l=>l.kind==='text');
  for(const [index,key] of ['headline','body','cta'].entries()){
   if(!fields[key])continue;
   const target=text[Math.min(index+1,text.length-1)];
   if(target)target.text=fields[key].slice(0,160);
  }
  if(fields.headline)next.title=fields.headline.replace(/\s+/g,' ').slice(0,120);
  if(design.layers.length&&!window.confirm('Replace the open design with this suggested layout?'))return;
  setDesign(next);setSelected('');setMessage('AI draft applied. Edit the text and add your own images before exporting.');
 }
 const browserLink='https://www.pinterest.com/search/pins/?q='+encodeURIComponent((query.trim()||'graphic design layout inspiration').slice(0,100));
 return <section className="graphic-studio" aria-label="Graphic design studio">
  <header className="graphic-toolbar">
   <div><h2>Graphic studio</h2><input aria-label="Design title" maxLength={120} value={design.title} onChange={e=>update({title:e.target.value})} disabled={readOnly}/></div>
   <div className="graphic-actions">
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
     {suggested.length===0&&<p>No templates match this search. Try a shorter search or another category.</p>}
     {!readOnly&&<button type="button" className="btn" onClick={()=>{if(!design.layers.length||window.confirm('Replace the open design with a blank canvas?')){update({layers:[],title:'Untitled design'});setSelected('');}}}>Blank canvas</button>}
     <div className="graphic-templates">{suggested.map(t=><button type="button" key={t.id} disabled={readOnly} title={t.guidance} onClick={()=>useTemplate(t.id)}><div className="graphic-thumbnail"><Board design={t.design}/></div><b>{t.name}</b><small>{t.format}</small></button>)}</div>
     <a className="graphic-pinterest" href={browserLink} target="_blank" rel="noreferrer">Explore references on Pinterest ↗</a>
    </>}
    {activeTab==='Text'&&<><h3>Add text</h3>{[['Headline',11,700],['Subheading',6,700],['Body copy',4,400]].map(([label,fontSize,weight])=><button type="button" className="btn" key={label} disabled={readOnly} onClick={()=>add('text',{label:String(label),text:String(label),fontSize:Number(fontSize),weight:weight===700?700:400})}>{label}</button>)}</>}
    {activeTab==='Elements'&&<><h3>Elements</h3><button type="button" className="btn" disabled={readOnly} onClick={()=>add('rectangle')}>Rectangle</button><button type="button" className="btn" disabled={readOnly} onClick={()=>add('ellipse',{height:Math.min(100,32*design.width/design.height)})}>Circle</button><button type="button" className="btn" disabled={readOnly} onClick={()=>add('rectangle',{label:'Rule',height:1,width:50})}>Rule</button></>}
    {activeTab==='Uploads'&&<><h3>Images</h3><button type="button" className="btn" disabled={readOnly} onClick={()=>requestImage()}>Upload an image</button>{safeImage(brand.logo)&&<button type="button" className="btn" disabled={readOnly} onClick={()=>add('image',{label:'Business logo',src:brand.logo,width:25,height:24})}>Add brand logo</button>}<p>JPG, PNG or WebP up to 12 MB.</p></>}
    {activeTab==='Layers'&&<><h3>Layers</h3>{!design.layers.length&&<p>Add text, shapes or an image to start.</p>}<ol className="graphic-layers">{[...design.layers].reverse().map(l=><li key={l.id}><button type="button" aria-pressed={selected===l.id} onClick={()=>{chooseTool('select');pickLayer(l.id);}}>{l.label}{l.locked?' · locked':''}</button></li>)}</ol>
     {selection&&<fieldset disabled={readOnly||selection.locked} className="graphic-layer-settings">
      <div className="graphic-actions"><button type="button" className="btn" aria-label="Bring forward" onClick={()=>move(1)}><ArrowUp size={15}/></button><button type="button" className="btn" aria-label="Send backward" onClick={()=>move(-1)}><ArrowDown size={15}/></button><button type="button" className="btn" aria-label="Duplicate layer" onClick={()=>{const {id: _id,...copy}=selection;void _id;add(copy.kind,{...copy,x:bound(copy.x+3,0,96),y:bound(copy.y+3,0,96)});}}><Copy size={15}/></button><button type="button" className="btn" onClick={removeSelection}>Delete</button></div>
      {selection.kind==='text'&&<><label>Text<textarea rows={3} maxLength={700} value={selection.text} onChange={e=>patchLayer(selection.id,{text:e.target.value})}/></label><div className="graphic-layer-grid"><label>Typeface<select value={selection.font} onChange={e=>patchLayer(selection.id,{font:e.target.value as EditorLayer['font']})}><option value="sans">Sans serif</option><option value="serif">Serif</option><option value="display">Display</option></select></label><label>Weight<select value={selection.weight} onChange={e=>patchLayer(selection.id,{weight:e.target.value==='700'?700:400})}><option value={400}>Regular</option><option value={700}>Bold</option></select></label></div></>}
      <div className="graphic-layer-grid">{numericLayerFields.filter(([field])=>field!=='fontSize'||selection.kind==='text').map(([key,label,min,max])=><label key={key}>{label} (%)<input key={selection.id+key+selection[key]} type="number" min={min} max={max} step="0.1" defaultValue={Math.round(Number(selection[key])*10)/10} onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber))patchLayer(selection.id,{[key]:bound(e.target.valueAsNumber,min,max)});else e.target.value=String(selection[key]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>)}</div>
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
     <button type="button" title="Crop image" disabled={!unlocked||selection?.kind!=='image'} aria-expanded={cropOpen} onClick={()=>{setTool('select');setCropOpen(open=>!open);}}><Crop size={17}/><span>Crop</span></button>
     <button type="button" title="Replace image" disabled={!unlocked||selection?.kind!=='image'} onClick={()=>{if(selection)requestImage(selection.id);}}><Replace size={17}/><span>Replace</span></button>
     <button type="button" title="Copy layer style" disabled={!selection} onClick={copyStyle}><Copy size={17}/><span>Copy style</span></button>
     <button type="button" title="Paste layer style" disabled={!unlocked||!styleCopy} onClick={pasteStyle}><Clipboard size={17}/><span>Paste style</span></button>
     <button type="button" title="Add a shape" onClick={()=>{chooseTool('select');setActiveTab('Elements');}}><Shapes size={17}/><span>Shape</span></button>
     <button type="button" title="Add an image" onClick={()=>requestImage()}><ImagePlus size={17}/><span>Image</span></button>
     <button type="button" title={selection?.locked?'Unlock layer':'Lock layer'} disabled={!selection} aria-pressed={Boolean(selection?.locked)} onClick={()=>{if(selection){patchLayer(selection.id,{locked:!selection.locked},true);setCropOpen(false);}}}>{selection?.locked?<Lock size={17}/>:<Unlock size={17}/>}<span>{selection?.locked?'Unlock':'Lock'}</span></button>
     <button type="button" title="Delete layer" disabled={!unlocked} onClick={removeSelection}><Trash2 size={17}/><span>Delete</span></button>
    </div>
    <div className="graphic-right-settings">
     <label>Colour<input type="color" aria-label="Tool or layer colour" disabled={tool==='select'&&Boolean(selection?.locked)} value={tool==='select'&&selection&&selection.kind!=='image'?selection.color:brushColor} onChange={e=>setColour(e.target.value)}/></label>
     {selection?.kind==='text'&&<label>Font size (%)<input key={selection.id+selection.fontSize} type="number" min={1} max={35} step=".1" defaultValue={selection.fontSize} disabled={!unlocked}
       onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber))patchLayer(selection.id,{fontSize:bound(e.target.valueAsNumber,1,35)});else e.target.value=String(selection.fontSize);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>}
     {tool==='pencil'&&<label>Stroke size<input type="range" min=".2" max="4" step=".1" value={brushSize} onChange={e=>setBrushSize(Number(e.target.value))}/></label>}
     {tool==='eraser'&&<label>Eraser size<input type="range" min=".5" max="12" step=".1" value={eraseSize} onChange={e=>setEraseSize(Number(e.target.value))}/></label>}
     {unlocked&&Boolean(selection?.erasures?.length)&&<button type="button" className="btn" onClick={()=>{if(selection)patchLayer(selection.id,{erasures:[]});}}>Reset eraser marks</button>}
     {cropOpen&&unlocked&&selection?.kind==='image'&&<fieldset className="graphic-crop">
      <legend>Image crop</legend>
      {([['zoom','Zoom',100,400],['x','Horizontal',0,100],['y','Vertical',0,100]] as const).map(([key,label,min,max])=><label key={key}>{label}<input type="range" min={min} max={max} value={(selection.crop||imageCropDefault)[key]} onChange={e=>patchLayer(selection.id,{crop:{...selection.crop||imageCropDefault,[key]:Number(e.target.value)}})}/></label>)}
      <div className="graphic-actions"><button type="button" className="btn" onClick={()=>patchLayer(selection.id,{crop:undefined})}>Reset</button><button type="button" className="btn" onClick={()=>setCropOpen(false)}>Done</button></div>
     </fieldset>}
    </div>
   </aside>}
  </div>
 </section>;
}
