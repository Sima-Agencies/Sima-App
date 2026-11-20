import type {EditorLayer} from './graphic-controls';

export const graphicElementGroups = [
 {label:'Shapes & lines', items:[['rectangle','Rounded rectangle'],['ellipse','Circle'],['triangle','Triangle'],['star','Star'],['diamond','Diamond'],['hexagon','Hexagon'],['line','Line'],['arrow','Arrow']]},
 {label:'Information', items:[['chart','Bar chart'],['sheet','Sheet'],['form','Form layout']]},
 {label:'Image layouts', items:[['frame','Photo frame'],['mockup','Phone mockup'],['desktop','Desktop mockup']]},
] as const;

export const elementContentFor = {
 chart:'Design,72\nStrategy,49\nDelivery,86',
 sheet:'Item,Qty,Total\nDesign,1,R 500\nDelivery,1,R 250',
 form:'Name\nEmail\nMessage',
} as const;
export const svgRound=(value:number)=>Number(value.toFixed(3));

type Box={x:number;y:number;width:number;height:number};
export const imageLayer=(kind:EditorLayer['kind'])=>kind==='image'||kind==='frame'||kind==='mockup'||kind==='desktop';

export function imageFrame(kind:EditorLayer['kind'], {x,y,width,height}:Box):Box{
 if(kind==='mockup')return {x:x+width*.075,y:y+height*.09,width:width*.85,height:height*.82};
 if(kind==='desktop')return {x:x+width*.048,y:y+height*.06,width:width*.904,height:height*.70};
 if(kind==='frame')return {x:x+width*.045,y:y+height*.045,width:width*.91,height:height*.91};
 return {x,y,width,height};
}
function starPoints({x,y,width,height}:Box){
 return Array.from({length:10},(_,n)=>{
  const angle=-Math.PI/2+Math.PI*n/5;
  const radius=n%2===0?.5:.22;
  return svgRound(x+width*(.5+Math.cos(angle)*radius))+','+svgRound(y+height*(.5+Math.sin(angle)*radius));
 }).join(' ');
}
export function ArtworkElement({layer:l,box,showPlaceholder}:{layer:EditorLayer;box:Box;showPlaceholder:boolean}){
 const {x,y,width:w,height:h}=box;
 const lineWeight=Math.max(1,Math.min(w,h)*.09);
 const typeSize=Math.max(w*.042,Math.min(w*.075,h*.12));
 if(l.kind==='triangle')return <polygon fill={l.color} points={`${x+w/2},${y} ${x+w},${y+h} ${x},${y+h}`}/>;
 if(l.kind==='diamond')return <polygon fill={l.color} points={`${x+w/2},${y} ${x+w},${y+h/2} ${x+w/2},${y+h} ${x},${y+h/2}`}/>;
 if(l.kind==='hexagon')return <polygon fill={l.color} points={`${x+w*.25},${y} ${x+w*.75},${y} ${x+w},${y+h*.5} ${x+w*.75},${y+h} ${x+w*.25},${y+h} ${x},${y+h*.5}`}/>;
 if(l.kind==='star')return <polygon fill={l.color} points={starPoints(box)}/>;
 if(l.kind==='line'||l.kind==='arrow'){
  const end=x+w*.98,mid=y+h/2;
  return <g fill="none" stroke={l.color} strokeWidth={lineWeight} strokeLinecap="round" strokeLinejoin="round">
   <path d={`M${x+w*.02} ${mid} H${end}`}/>
   {l.kind==='arrow'&&<path d={`M${end-w*.17} ${mid-h*.35} L${end} ${mid} L${end-w*.17} ${mid+h*.35}`}/>}
  </g>;
 }
 if(l.kind==='chart'){
  const records=(l.elementContent||elementContentFor.chart).split('\n').slice(0,8).flatMap(row=>{
   const split=row.lastIndexOf(',');
   const n=Number(row.slice(split+1).trim());
   return split>=1&&Number.isFinite(n)&&n>=0?[{name:row.slice(0,split).trim().slice(0,14),value:n}]:[];
  });
  if(!records.length)return null;
  const largest=Math.max(1,...records.map(r=>r.value)),barSpace=h*.78/records.length,textSize=Math.min(typeSize,barSpace*.55);
  return <g fontFamily="DM Sans, Arial, sans-serif">
   <rect x={x} y={y} width={w} height={h} rx={w*.04} fill="#f4f1f7"/>
   {records.map((record,i)=>{
    const row=y+h*.1+barSpace*i;
    return <g key={i}><text fill="#28232b" x={x+w*.05} y={row+barSpace*.58} fontSize={textSize}>{record.name}</text>
    <rect x={x+w*.32} y={row+barSpace*.19} width={w*.47*record.value/largest} height={barSpace*.62} rx={textSize*.2} fill={l.color}/>
    <text fill="#28232b" x={x+w*.92} textAnchor="end" y={row+barSpace*.58} fontSize={textSize}>{Number(record.value.toFixed(2))}</text></g>;
   })}
  </g>;
 }
 if(l.kind==='sheet'){
  const rows=(l.elementContent||elementContentFor.sheet).split('\n').slice(0,8).map(row=>row.split(',').slice(0,6));
  const columns=Math.max(1,...rows.map(row=>row.length)),height=h/rows.length,width=w/columns;
  const font=Math.min(height*.45,width*.14,typeSize);
  return <g fontFamily="DM Sans, Arial, sans-serif">
   {rows.map((row,r)=>Array.from({length:columns},(_,c)=><g key={r+':'+c}>
    <rect x={x+c*width} y={y+r*height} width={width} height={height} fill={r===0?l.color:r%2===1?'#faf8fb':'#eee8f2'} stroke="#d5ccdb" strokeWidth={w*.001}/>
    <text x={x+c*width+width*.07} y={y+r*height+height*.62} fontSize={font} fill={r===0?'white':'#28232b'}>{row[c]?.trim().slice(0,12)}</text>
   </g>))}
  </g>;
 }
 if(l.kind==='form'){
  const fields=(l.elementContent||elementContentFor.form).split('\n').map(x=>x.trim().slice(0,24)).filter(Boolean).slice(0,7);
  const height=h*.88/(fields.length||1),font=Math.min(typeSize,height*.27);
  return <g fontFamily="DM Sans, Arial, sans-serif">
   <rect x={x} y={y} width={w} height={h} rx={w*.04} fill="#f4f1f7"/>
   {fields.map((field,i)=><g key={i}><text x={x+w*.065} y={y+i*height+h*.065+font} fontSize={font} fill="#28232b">{field}</text>
   <rect x={x+w*.065} y={y+i*height+h*.065+font*1.45} width={w*.87} height={height*.46} rx={w*.016} fill="white" stroke={l.color} strokeWidth={w*.004}/></g>)}
  </g>;
 }
 if(l.kind==='frame'||l.kind==='mockup'||l.kind==='desktop'){
  const frame=imageFrame(l.kind,box);
  return <g>
   <rect x={x} y={y} width={w} height={l.kind==='desktop'?h*.83:h} rx={w*(l.kind==='mockup'?.15:.035)} fill={l.color}/>
   {l.kind==='desktop'&&<path fill={l.color} d={`M${x+w*.44} ${y+h*.79}h${w*.12}v${h*.13}h${w*.16}v${h*.07}h${-w*.44}v${-h*.07}h${w*.16}Z`}/>}
   <rect x={frame.x} y={frame.y} width={frame.width} height={frame.height} rx={w*.02} fill="#ece7ef"/>
   {showPlaceholder&&<path d={`M${frame.x+frame.width*.16} ${frame.y+frame.height*.72} q${frame.width*.3} ${-frame.height*.65} ${frame.width*.52} ${-frame.height*.20} l${frame.width*.18} ${frame.height*.2}`} fill="none" stroke="#9588a1" strokeWidth={w*.019}/>}
  </g>;
 }
 return null;
}
