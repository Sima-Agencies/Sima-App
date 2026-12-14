'use client';
import {useEffect,useState} from 'react';

export function useMobileNavVisibility(view:string,tab:string) {
 const [hidden,setHidden] = useState(false);
 useEffect(()=>{
  let last=0;
  const scroll=(event:Event)=>{
   const y=event.target instanceof HTMLElement ? event.target.scrollTop : window.scrollY;
   if(y===0||Math.abs(y-last)>8){setHidden(y>last&&y>90);last=y;}
  };
  window.addEventListener('scroll',scroll,{capture:true,passive:true});
  return ()=>window.removeEventListener('scroll',scroll,true);
 },[view,tab]);
 return hidden;
}
