export function isSameOrigin(request:Request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}
export async function readBoundedBytes(request:Pick<Request,'headers'|'body'>,maxBytes:number){
 if(Number(request.headers.get('content-length')||0)>maxBytes||!request.body)throw Error('payload_too_large');
 const reader=request.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('payload_too_large');}chunks.push(value);}}finally{reader.releaseLock();}
 const output=new Uint8Array(size);let at=0;for(const c of chunks){output.set(c,at);at+=c.length;}return output;
}

export async function readBoundedJson(request:Request, maxBytes:number):Promise<unknown> {
  if (!request.body) throw Error('invalid_json');
  return JSON.parse(new TextDecoder().decode(await readBoundedBytes(request,maxBytes)));
}
