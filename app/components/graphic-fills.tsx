import type {EditorLayer} from './graphic-controls';

export const textureOptions = [
 ['grain','Grunge grain'],['grid','Grid'],['dots','Halftone dots'],['contour','Contour lines'],['confetti','Confetti'],
] as const;

export const graphicFonts = {
 sans:['Sans serif','DM Sans, Arial, sans-serif'],
 serif:['Editorial serif','Georgia, serif'],
 display:['Heavy display','Impact, Arial Black, sans-serif'],
 geometric:['Geometric','Manrope, Arial, sans-serif'],
 mono:['Monospace','Courier New, monospace'],
 rounded:['Rounded','Trebuchet MS, Arial, sans-serif'],
 classic:['Classic serif','Palatino Linotype, Georgia, serif'],
 longshot:['LongShot','LongShot, Long Shot, Impact, Arial Narrow, sans-serif'],
 montserrat:['Montserrat','Montserrat, DM Sans, Arial, sans-serif'],
 millanova:['Millanova','Millanova, Brush Script MT, Segoe Script, cursive'],
 hanson:['Hanson Bold','Hanson, HansonBold, Hanson Bold, Arial Black, sans-serif'],
} as const;

export function GraphicFill({id,layer,x,y,w,h,radius}:{
 id:string;layer:EditorLayer;x:number;y:number;w:number;h:number;radius:number;
}){
 const tile=Math.max(10,Math.min(w,h)*.15);
 if(layer.kind==='gradient'){
  return <><defs><linearGradient id={id} x1="0" y1="0" x2={layer.gradientDirection==='across'?'1':'0'} y2={layer.gradientDirection==='across'?'0':'1'}>
    <stop offset="0" stopColor={layer.color} stopOpacity={(layer.gradientStart??100)/100}/>
    <stop offset="1" stopColor={layer.secondaryColor||layer.color} stopOpacity={(layer.gradientEnd??100)/100}/>
  </linearGradient></defs><rect x={x} y={y} width={w} height={h} rx={radius} fill={`url(#${id})`}/></>;
 }
 if(layer.kind!=='texture')return null;
 const color=layer.color;
 return <><defs><pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse" viewBox="0 0 100 100">
   {layer.texture==='grid'?<path d="M0 100V0H100" fill="none" stroke={color} strokeWidth="3"/>:
    layer.texture==='dots'?<><circle cx="25" cy="25" r="8" fill={color}/><circle cx="75" cy="75" r="8" fill={color}/></>:
    layer.texture==='contour'?<path d="M-15 97Q18 80 22 59T56 9Q76-9 113 4M-11 82Q10 66 11 49T53 1M-6 111Q26 98 38 60T75 24Q95 13 109 22M13 111Q37 100 52 62T85 39Q99 34 115 39M31 110Q58 99 64 76T98 56Q106 56 115 58M78 110Q87 81 113 79" fill="none" stroke={color} strokeWidth="2.4"/>:
    layer.texture==='confetti'?<path d="M12 15l9 6m47-9 5 14m17 19-12 8M27 68l-7 13m44-12 15 14M6 48l10 1m80 40-6 5" stroke={color} strokeWidth="4" strokeLinecap="round"/>:
    Array.from({length:65},(_,i)=><circle key={i} cx={(i*37+i*i*11)%100} cy={(i*61+i*i*3)%100} r={.45+(i%5)*.26} fill={color} opacity={.3+(i%4)*.15}/>)}
 </pattern></defs><rect x={x} y={y} width={w} height={h} rx={radius} fill={`url(#${id})`}/></>;
}
