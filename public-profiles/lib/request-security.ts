export function isSameOrigin(request:Request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}

export async function readBoundedJson(request:Request, maxBytes:number):Promise<unknown> {
  if (Number(request.headers.get('content-length')||0)>maxBytes) throw Error('payload_too_large');
  if (!request.body) throw Error('invalid_json');
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];let size=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>maxBytes){await reader.cancel();throw Error('payload_too_large');}
      chunks.push(value);
    }
  } finally {reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return JSON.parse(new TextDecoder().decode(bytes));
}
