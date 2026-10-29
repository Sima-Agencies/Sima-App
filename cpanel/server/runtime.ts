import storage from './storage.cjs';
export const env=new Proxy({DB:storage.DB,BUCKET:storage.BUCKET},{get(target:any,key:string){return key in target?target[key]:process.env[key];}}) as unknown as {DB:import('@cloudflare/workers-types').D1Database;BUCKET:any;[key:string]:any};
