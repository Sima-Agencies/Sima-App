'use client';
import {useCallback,useState,useSyncExternalStore} from 'react';

const changeEvent='sima-local-preference';
export function useLocalPreference(key:string){
 const [fallback,setFallback]=useState<{key:string;value:string}|null>(null);
 const subscribe=useCallback((notify:()=>void)=>{
  function change(event:Event){
   if(event instanceof StorageEvent&&event.key!==key)return;
   if(event instanceof CustomEvent&&event.detail!==key)return;
   notify();
  }
  window.addEventListener('storage',change);
  window.addEventListener(changeEvent,change);
  return ()=>{window.removeEventListener('storage',change);window.removeEventListener(changeEvent,change);};
 },[key]);
 const snapshot=useCallback(()=>{try{return localStorage.getItem(key)}catch{return null}},[key]);
 const raw=useSyncExternalStore(subscribe,snapshot,()=>null);
 const set=useCallback((value:string)=>{
  try{localStorage.setItem(key,value);window.dispatchEvent(new CustomEvent(changeEvent,{detail:key}));}
  catch{setFallback({key,value});}
 },[key]);
 return [fallback?.key===key?fallback.value:raw,set] as const;
}
