'use client';
import {useSyncExternalStore} from 'react';
import {Moon,Sun} from 'lucide-react';

type Theme='light'|'dark';
const key='sima-appearance';

function readTheme():Theme{return document.documentElement.dataset.theme==='dark'?'dark':'light'}
function subscribe(listener:()=>void){window.addEventListener('sima-theme-change',listener);return()=>window.removeEventListener('sima-theme-change',listener)}

export function ThemeControl({compact=false}:{compact?:boolean}){
 const theme=useSyncExternalStore(subscribe,readTheme,()=> 'light' as Theme);
 function toggle(){const next=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem(key,next)}catch{}window.dispatchEvent(new Event('sima-theme-change'))}
 return <button type="button" className={'theme-control '+(compact?'compact':'')} onClick={toggle} aria-label={'Switch to '+(theme==='dark'?'light':'dark')+' appearance'} title={theme==='dark'?'Use light appearance':'Use dark appearance'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}<span>{theme==='dark'?'Light':'Dark'}</span></button>;
}
