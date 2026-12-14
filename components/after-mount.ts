// Schedule the initial browser read or request after the current commit.
// When a workspace changes immediately, skip the obsolete queued read.
export function afterMount(read:()=>void,dispose?:()=>void){
 let active=true;
 queueMicrotask(()=>{if(active)read();});
 return ()=>{active=false;dispose?.();};
}
