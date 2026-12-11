'use client';
import {useState} from 'react';
export function PushControl(){const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);return <><button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{
 if(!('serviceWorker' in navigator)||!('PushManager' in window))throw Error('Use a supported browser. On iPhone, install SIMA on your home screen first.');
 const response=await fetch('/api/push'),config=await response.json() as {publicKey?:string;configured?:boolean};if(!response.ok||!config.configured||!config.publicKey)throw Error('Push notifications are not configured for this account yet.');
 const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Notifications are blocked. You can enable them in browser settings.');
 const registration=await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;const key=Uint8Array.from(atob(config.publicKey.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const subscription=await registration.pushManager.getSubscription()||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 const saved=await fetch('/api/push'+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'subscribe',endpoint:subscription.endpoint})});if(!saved.ok)throw Error('Could not register this device. Please retry.');
 const test=await fetch('/api/push'+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'test'})}),result=await test.json() as {sent?:number};setMessage(result.sent?'Enabled. A test alert was accepted by your browser push service.':'Device registered; test delivery failed. Please retry.');
 }catch(error){setMessage(error instanceof Error?error.message:'Unable to enable notifications')}finally{setBusy(false)}}}>{busy?'Enabling…':'Enable push notifications'}</button>{message&&<p role="status">{message}</p>}</>}
