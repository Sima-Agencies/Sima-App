const DAY_MS=86_400_000;
export const zoomDays={Week:7,Month:31,Quarter:92} as const;
export type TimelineZoom=keyof typeof zoomDays;

export function addTimelineDays(value:string,days:number){
 const timestamp=Date.parse(value.slice(0,10)+'T00:00:00Z');
 return Number.isFinite(timestamp)?new Date(timestamp+days*DAY_MS).toISOString().slice(0,10):'';
}

export function dayOffset(origin:string,date:string){
 return (Date.parse(date.slice(0,10)+'T00:00:00Z')-Date.parse(origin.slice(0,10)+'T00:00:00Z'))/DAY_MS;
}

export function datePixel(origin:string,date:string,zoom:TimelineZoom,width:number){
 return dayOffset(origin,date)*width/zoomDays[zoom];
}

export function dependencyCycle(items:{id:string;startsAfter?:string}[]){
 const parents=new Map(items.map(item=>[item.id,item.startsAfter]));
 const visited=new Set<string>();
 for(const id of parents.keys()){
  const path=new Set<string>();
  for(let at:string|undefined=id;at&&!visited.has(at);at=parents.get(at)){
   if(path.has(at))return true;
   path.add(at);
  }
  for(const item of path)visited.add(item);
 }
 return false;
}
