'use client';

import {useEffect,useId,useRef,useState,type PointerEvent} from 'react';
import {ArrowDown,ArrowUp,Copy,Download,ImagePlus,Layers,Palette,Save,Search,Shapes,Sparkles,Type} from 'lucide-react';
import {WorkflowDraft} from './workflow-draft';
import {graphicFormats,graphicTemplates,suggestGraphicTemplates,type GraphicDocument,type GraphicLayer} from './templates';

type Brand={business:string;primary:string;accent:string;logo:string};
type Props={brand:Brand;readOnly?:boolean;saved?:string;onSave?:(value:string)=>Promise<boolean>};
const limit=1_200_000;
const colours=/^#[0-9a-f]{6}$/i;
const imageData=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const safeImage=(src:string)=>imageData.test(src)||/^\/assets\/[a-z\d_-]+\.(png|jpe?g|webp)$/i.test(src);
const fonts={display:'Impact, Arial Black, sans-serif',sans:'DM Sans, Arial, sans-serif',serif:'Georgia, serif'};
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,max));
const numbered=(v:unknown,min:number,max:number,fallback:number)=>typeof v==='number'&&Number.isFinite(v)?bound(v,min,max):fallback;
const colour=(v:unknown,fallback:string)=>typeof v==='string'&&colours.test(v)?v:fallback;

function restore(raw:string):GraphicDocument|null{
 if(!raw||raw.length>limit)return null;
 try{
  const d=JSON.parse(raw) as GraphicDocument;
  if(!d||typeof d.title!=='string'||!Array.isArray(d.layers))return null;
  return {title:d.title.slice(0,120),width:numbered(d.width,320,4096,1080),height:numbered(d.height,320,4096,1350),background:colour(d.background,'#ffffff'),
   layers:d.layers.slice(0,40).flatMap((l)=>{
    if(!l||!['text','rectangle','ellipse','image'].includes(l.kind))return [];
    if(l.kind==='image'&&(typeof l.src!=='string'||!safeImage(l.src)))return [];
    return [{id:crypto.randomUUID(),kind:l.kind,label:String(l.label||l.kind).slice(0,80),text:String(l.text||'').slice(0,700),src:l.kind==='image'?l.src:'',
     x:numbered(l.x,0,96,10),y:numbered(l.y,0,96,10),width:numbered(l.width,2,100,55),height:numbered(l.height,2,100,15),
     color:colour(l.color,'#242127'),fontSize:numbered(l.fontSize,1,35,6),font:Object.hasOwn(fonts,l.font)?l.font:'sans',
     weight:l.weight===700?700:400,opacity:numbered(l.opacity,0,100,100)}];
   })};
 }catch{return null;}
}

function Board({design,selected,onPick,svgRef,preview=false}:{design:GraphicDocument;selected?:string;onPick?:(event:PointerEvent<SVGGElement>,l:GraphicLayer)=>void;svgRef?:React.RefObject<SVGSVGElement|null>;preview?:boolean}){
 const instanceId=useId();
 const {width,height}=design;
 return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={design.title||'Untitled design'}>
  <rect width={width} height={height} fill={design.background}/>
  {design.layers.map((l,index)=>{
   const x=l.x*width/100,y=l.y*height/100,w=l.width*width/100,h=l.height*height/100,f=l.fontSize*width/100;
   const characters=Math.max(3,Math.floor(w/(f*.55))),clipId=`graphic-${instanceId}-${index}`;
   const lines=l.text.split('\n').flatMap(line=>{
    let current='';const wrapped:string[]=[];
    for(const word of line.split(/\s+/)){if(current&&(current+' '+word).length>characters){wrapped.push(current);current='';}current+=(current?' ':'')+word;}
    return [...wrapped,current];
   }).slice(0,18);
   return <g key={l.id} opacity={l.opacity/100} onPointerDown={onPick?event=>onPick(event,l):undefined} style={onPick?{cursor:'move'}:undefined}>
    {!preview&&onPick&&<rect x={x} y={y} width={w} height={h} fill="transparent" data-editor-only="true"/>}
    {l.kind==='rectangle'&&<rect x={x} y={y} width={w} height={h} fill={l.color}/>}
    {l.kind==='ellipse'&&<ellipse cx={x+w/2} cy={y+h/2} rx={w/2} ry={h/2} fill={l.color}/>}
    {l.kind==='image'&&safeImage(l.src)&&<image href={l.src} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice"/>}
    {l.kind==='text'&&<>
     <defs><clipPath id={clipId}><rect x={x} y={y} width={w} height={Math.max(h,f*1.15*lines.length)}/></clipPath></defs>
     <text x={x} y={y+f*.8} fill={l.color} fontFamily={fonts[l.font]} fontWeight={l.weight} fontSize={f} clipPath={`url(#${clipId})`}>
      {lines.map((line,i)=><tspan key={i} x={x} dy={i?f*1.12:0}>{line}</tspan>)}
     </text>
    </>}
    {selected===l.id&&<rect data-editor-only="true" x={x} y={y} width={w} height={h} fill="none" vectorEffect="non-scaling-stroke" stroke="#995aff" strokeWidth="2" pointerEvents="none"/>}
   </g>;
  })}
 </svg>;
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

export function GraphicStudio({brand,readOnly=false,saved='',onSave}:Props){
 const [design,setDesign]=useState<GraphicDocument>(()=>restore(saved)||initial());
 const [activeTab,setActiveTab]=useState<Tab>('Templates'),[selected,setSelected]=useState(''),[message,setMessage]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false);
 const [sizeOpen,setSizeOpen]=useState(false),[zoom,setZoom]=useState(100);
 const svg=useRef<SVGSVGElement>(null),lastSaved=useRef(saved),upload=useRef<HTMLInputElement>(null);
 const drag=useRef<{id:string;clientX:number;clientY:number;x:number;y:number;width:number;height:number}|null>(null);
 useEffect(()=>{if(saved!==lastSaved.current){const next=restore(saved);if(next){setDesign(next);setSelected('');}lastSaved.current=saved;}},[saved]);
 const selection=design.layers.find(l=>l.id===selected);
 const update=(patch:Partial<GraphicDocument>)=>{if(!readOnly)setDesign(d=>({...d,...patch}));};
 const patchLayer=(id:string,patch:Partial<GraphicLayer>)=>{if(!readOnly)setDesign(d=>({...d,layers:d.layers.map(l=>l.id===id?{...l,...patch}:l)}));};
 const add=(kind:GraphicLayer['kind'],more:Partial<GraphicLayer>={})=>{
  if(readOnly)return;
  if(design.layers.length>=40){setMessage('A design can contain up to 40 layers.');return;}
  const layer:GraphicLayer={id:crypto.randomUUID(),kind,label:kind==='image'?'Image':kind==='text'?'Text':kind==='ellipse'?'Circle':'Rectangle',
   x:12,y:18,width:kind==='text'?76:32,height:kind==='text'?12:26,color:colour(kind==='text'?brand.primary:brand.accent,'#563e73'),
   fontSize:6,text:kind==='text'?'Add your text':'',font:'sans',weight:700,opacity:100,src:'',...more};
  const next={...design,layers:[...design.layers,layer]};
  if(JSON.stringify(next).length>limit){setMessage('This design has reached the 1.2 MB workspace limit. Remove a large image before adding more.');return;}
  setDesign(next);setSelected(layer.id);setActiveTab('Layers');setMessage('');
 };
 const move=(delta:number)=>{
  if(!selection||readOnly)return;
  const layers=[...design.layers],i=layers.findIndex(l=>l.id===selection.id),j=i+delta;
  if(j<0||j>=layers.length)return;
  [layers[i],layers[j]]=[layers[j],layers[i]];update({layers});
 };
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
   const clone=svg.current.cloneNode(true) as SVGSVGElement;
   clone.querySelectorAll('[data-editor-only]').forEach(n=>n.remove());
   for(const image of clone.querySelectorAll('image')){
    const href=image.getAttribute('href')||'';
    if(href.startsWith('/assets/')){
     const response=await fetch(href);if(!response.ok)throw Error('One of your images could not be included.');
     const blob=await response.blob(),asset=await makeImage(new File([blob],'asset',{type:blob.type}));
     image.setAttribute('href',asset);
    }
   }
   const file=design.title.replace(/[^a-z\d]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'sima-design';
   const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'});
   if(format==='svg'){saveFile(blob,file+'.svg');return;}
   const url=URL.createObjectURL(blob);
   try{
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=design.width;canvas.height=design.height;
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('PNG export is unavailable in this browser.');
    ctx.drawImage(image,0,0);
    const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png)throw Error('The PNG could not be created.');
    saveFile(png,file+'.png');
   }finally{URL.revokeObjectURL(url);}
  }catch(e){setMessage(e instanceof Error?e.message:'Your design could not be exported.');}
  finally{setBusy(false);}
 }
 const suggested=suggestGraphicTemplates(query);
 function useTemplate(id:string){
  const template=graphicTemplates.find(t=>t.id===id);
  if(!template||readOnly)return;
  if(design.layers.length&&design.title!==template.design.title&&!window.confirm('Start from this template? This replaces the open design.'))return;
  const next=structuredClone(template.design);setDesign(next);setSelected('');setMessage('');
 }
 function pick(event:PointerEvent<SVGGElement>,l:GraphicLayer){
  if(readOnly)return;
  event.preventDefault();setSelected(l.id);
  const target=svg.current,bounds=target?.getBoundingClientRect();if(!target||!bounds)return;
  target.setPointerCapture(event.pointerId);
  drag.current={id:l.id,clientX:event.clientX,clientY:event.clientY,x:l.x,y:l.y,width:bounds.width,height:bounds.height};
 }
 function pointerMove(event:PointerEvent<HTMLDivElement>){
  const start=drag.current;if(!start)return;
  patchLayer(start.id,{x:bound(start.x+(event.clientX-start.clientX)/start.width*100,0,96),y:bound(start.y+(event.clientY-start.clientY)/start.height*100,0,96)});
 }
 function applyAi(fields:Record<string,string>){
  const template=suggestGraphicTemplates(fields.style||query)[0],next=structuredClone(template.design);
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
  <div className="graphic-grid">
   <nav className="graphic-tools" aria-label="Design tools">{tabs.map(([name,Icon])=><button type="button" key={name} aria-pressed={activeTab===name} onClick={()=>setActiveTab(name)}><Icon size={19}/><span>{name}</span></button>)}</nav>
   <div className="graphic-library">
    {activeTab==='Templates'&&<>
     <h3>Templates</h3>
     <label className="graphic-search"><Search size={15}/><input value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} placeholder="Find a style or format" aria-label="Find a design template"/></label>
     <p>{query.trim()?'Suggested templates':'Start with a template or a blank canvas.'}</p>
     {!readOnly&&<button type="button" className="btn" onClick={()=>{if(!design.layers.length||window.confirm('Replace the open design with a blank canvas?')){update({layers:[],title:'Untitled design'});setSelected('');}}}>Blank canvas</button>}
     <div className="graphic-templates">{suggested.map(t=><button type="button" key={t.id} disabled={readOnly} title={t.guidance} onClick={()=>useTemplate(t.id)}><div className="graphic-thumbnail"><Board design={t.design} preview/></div><b>{t.name}</b><small>{t.format}</small></button>)}</div>
     <a className="graphic-pinterest" href={browserLink} target="_blank" rel="noreferrer">Explore references on Pinterest ↗</a>
    </>}
    {activeTab==='Text'&&<><h3>Add text</h3>{[['Headline',11,700],['Subheading',6,700],['Body copy',4,400]].map(([label,fontSize,weight])=><button type="button" className="btn" key={label} disabled={readOnly} onClick={()=>add('text',{label:String(label),text:String(label),fontSize:Number(fontSize),weight:weight===700?700:400})}>{label}</button>)}</>}
    {activeTab==='Elements'&&<><h3>Elements</h3><button type="button" className="btn" disabled={readOnly} onClick={()=>add('rectangle')}>Rectangle</button><button type="button" className="btn" disabled={readOnly} onClick={()=>add('ellipse',{height:Math.min(100,32*design.width/design.height)})}>Circle</button><button type="button" className="btn" disabled={readOnly} onClick={()=>add('rectangle',{label:'Rule',height:1,width:50})}>Rule</button></>}
    {activeTab==='Uploads'&&<><h3>Images</h3><input ref={upload} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{add('image',{label:f.name.slice(0,80),src:await makeImage(f),width:55,height:50});}catch(x){setMessage(x instanceof Error?x.message:'Image upload failed.');}}}/><button type="button" className="btn" disabled={readOnly} onClick={()=>upload.current?.click()}>Upload an image</button>{safeImage(brand.logo)&&<button type="button" className="btn" disabled={readOnly} onClick={()=>add('image',{label:'Business logo',src:brand.logo,width:25,height:24})}>Add brand logo</button>}<p>JPG, PNG or WebP up to 12 MB.</p></>}
    {activeTab==='Layers'&&<><h3>Layers</h3>{!design.layers.length&&<p>Add text, shapes or an image to start.</p>}<ol className="graphic-layers">{[...design.layers].reverse().map(l=><li key={l.id}><button type="button" aria-pressed={selected===l.id} onClick={()=>setSelected(l.id)}>{l.label}</button></li>)}</ol>
     {selection&&<fieldset disabled={readOnly} className="graphic-layer-settings">
      <div className="graphic-actions"><button type="button" className="btn" aria-label="Bring forward" onClick={()=>move(1)}><ArrowUp size={15}/></button><button type="button" className="btn" aria-label="Send backward" onClick={()=>move(-1)}><ArrowDown size={15}/></button><button type="button" className="btn" aria-label="Duplicate layer" onClick={()=>{const {id: _id,...copy}=selection;void _id;add(copy.kind,{...copy,x:bound(copy.x+3,0,96),y:bound(copy.y+3,0,96)});}}><Copy size={15}/></button><button type="button" className="btn" onClick={()=>{update({layers:design.layers.filter(l=>l.id!==selection.id)});setSelected('');}}>Delete</button></div>
      {selection.kind==='text'&&<><label>Text<textarea rows={3} maxLength={700} value={selection.text} onChange={e=>patchLayer(selection.id,{text:e.target.value})}/></label><div className="graphic-layer-grid"><label>Typeface<select value={selection.font} onChange={e=>patchLayer(selection.id,{font:e.target.value as GraphicLayer['font']})}><option value="sans">Sans serif</option><option value="serif">Serif</option><option value="display">Display</option></select></label><label>Weight<select value={selection.weight} onChange={e=>patchLayer(selection.id,{weight:e.target.value==='700'?700:400})}><option value={400}>Regular</option><option value={700}>Bold</option></select></label></div></>}
      <div className="graphic-layer-grid">{numericLayerFields.filter(([field])=>field!=='fontSize'||selection.kind==='text').map(([key,label,min,max])=><label key={key}>{label} (%)<input key={selection.id+key+selection[key]} type="number" min={min} max={max} step="0.1" defaultValue={Math.round(Number(selection[key])*10)/10} onBlur={e=>{if(Number.isFinite(e.target.valueAsNumber))patchLayer(selection.id,{[key]:bound(e.target.valueAsNumber,min,max)});else e.target.value=String(selection[key]);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>)}</div>
      {selection.kind!=='image'&&<label>Colour<input type="color" value={selection.color} onChange={e=>patchLayer(selection.id,{color:e.target.value})}/></label>}
     </fieldset>}
    </>}
    {activeTab==='AI creator'&&<><h3>AI creator</h3><p>Describe the audience, format and style. SIMA AI drafts wording and suggests a layout from the templates.</p>{readOnly?<p>AI drafting is available in an editable workspace.</p>:<WorkflowDraft kind="graphic" readOnly={readOnly} context={JSON.stringify({business:brand.business,preferredFormat:design.width+' × '+design.height,templateStyles:graphicTemplates.map(t=>t.name)})} onUse={applyAi}/>}</>}
   </div>
   <div className="graphic-stage" onPointerMove={pointerMove} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
    <div className="graphic-stage-scroll"><div className="graphic-artboard" style={{width:zoom+'%',maxWidth:Math.round(600*zoom/100)+'px',aspectRatio:design.width+'/'+design.height}}><Board svgRef={svg} design={design} selected={selected} onPick={readOnly?undefined:pick}/></div></div>
    <footer><span>{design.width} × {design.height} px</span><label>Zoom <input type="range" min={50} max={150} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label></footer>
   </div>
  </div>
 </section>;
}
