'use client';
import {useEffect,useRef} from 'react';
import type {LucideIcon} from 'lucide-react';
export function DimensionalIcon({icon:Icon,kind}:{icon:LucideIcon,kind:string}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=ref.current;if(!el)return;let visible=true,frame=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const update=()=>{frame=0;const stop=reduced.matches||document.documentElement.dataset.motion==='off';el.dataset.moving=String(visible&&!stop);if(stop){el.style.setProperty('--turn','0deg');el.style.setProperty('--tilt','0deg');return;}if(visible){const y=el.getBoundingClientRect().top/innerHeight;el.style.setProperty('--turn',Math.max(-35,Math.min(35,(.5-y)*38))+'deg');el.style.setProperty('--tilt',Math.max(-16,Math.min(16,(.5-y)*18))+'deg');}};
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()});observer.observe(el);window.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('sima-visual-preferences',schedule);reduced.addEventListener('change',schedule);schedule();
 return()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule,true);window.removeEventListener('sima-visual-preferences',schedule);reduced.removeEventListener('change',schedule)}},[]);
 return <div ref={ref} className={'dimensional-scene model-'+kind} aria-hidden="true"><div className="model-shadow"/><div className="model-float"><div className="model-solid">{Array.from({length:16},(_,i)=><div className="model-layer" key={i} style={{transform:`translateZ(${i*2}px)`}}/>)}<div className="model-face"><Icon size={72} strokeWidth={2.3}/></div><div className="model-ring"/><div className="model-ball ball-one"/><div className="model-ball ball-two"/></div></div></div>
}
