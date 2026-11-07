import {env} from 'cloudflare:workers';
export async function profileService(path:string,body?:unknown){
 if(!env.PROFILE_SERVICE_URL||!env.PROFILE_PUBLISH_KEY)throw Error('Public profile publishing is not connected yet. Your draft is saved privately.');
 const r=await fetch(env.PROFILE_SERVICE_URL+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+env.PROFILE_PUBLISH_KEY,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 const value=await r.json() as {error?:string};if(!r.ok)throw Error(value.error||'The public profile service could not complete this request.');return value;
}
export async function publicProfileId(workspace:string,demo=false){if(demo)return 'luleka-demo';return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((env.PROFILE_PUBLISH_KEY||'')+workspace)))).map(v=>v.toString(16).padStart(2,'0')).join('');}

