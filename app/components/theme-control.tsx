'use client';
import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';

type Theme='light'|'dark';
const key='sima-appearance';

export function ThemeControl({compact=false}:{compact?:boolean}){
 const [theme,setTheme]=useState<Theme>('light');
 useEffect(()=>{
  const saved=localStorage.getItem(key);
  const next:Theme=saved==='light'||saved==='dark'?saved:window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  setTheme(next);document.documentElement.dataset.theme=next;
 },[]);
 function toggle(){const next=theme==='dark'?'light':'dark';setTheme(next);document.documentElement.dataset.theme=next;try{localStorage.setItem(key,next)}catch{}}
 return <button type="button" className={'theme-control '+(compact?'compact':'')} onClick={toggle} aria-label={'Switch to '+(theme==='dark'?'light':'dark')+' appearance'} title={theme==='dark'?'Use light appearance':'Use dark appearance'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}<span>{theme==='dark'?'Light':'Dark'}</span></button>;
}
