import {env} from 'cloudflare:workers';
export const pushEndpointAllowed=(value:string)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com','notify.windows.com'].some(host=>u.hostname===host||u.hostname.endsWith('.'+host))}catch{return false}};
const encoded=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function sendWorkspacePush(workspace:string){
 if(!env.DB||!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_JWK)return {sent:0};
 const rows=await env.DB.prepare('SELECT endpoint FROM sima_push_subscriptions WHERE workspace_id=? LIMIT 30').bind(workspace).all<{endpoint:string}>();
 const key=await crypto.subtle.importKey('jwk',JSON.parse(env.VAPID_PRIVATE_JWK),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);let sent=0;
 await Promise.all(rows.results.map(async({endpoint})=>{if(!pushEndpointAllowed(endpoint))return;try{
  const data=encoded(new TextEncoder().encode(JSON.stringify({typ:'JWT',alg:'ES256'})))+'.'+encoded(new TextEncoder().encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'mailto:admin@simaagencies.co.za'})));
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,new TextEncoder().encode(data));
  const response=await fetch(endpoint,{method:'POST',headers:{Authorization:`vapid t=${data}.${encoded(new Uint8Array(signature))}, k=${env.VAPID_PUBLIC_KEY}`,TTL:'300'},signal:AbortSignal.timeout(5000)});
  if(response.ok)sent++;else if([404,410].includes(response.status))await env.DB!.prepare('DELETE FROM sima_push_subscriptions WHERE endpoint=?').bind(endpoint).run();
 }catch{/* A failed notification must never undo a saved booking. */}}));return {sent};
}
