// Uncompressed ZIP for bounded document packs; no external archive service receives files.
const encoder=new TextEncoder();
function crc(bytes:Uint8Array){let n=0xffffffff;for(const byte of bytes){n^=byte;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;}
const word=(v:DataView,offset:number,n:number)=>v.setUint16(offset,n,true),long=(v:DataView,offset:number,n:number)=>v.setUint32(offset,n,true);
export function makeZip(files:{name:string,data:Uint8Array}[]){const chunks:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
 for(const file of files){const name=encoder.encode(file.name),header=new Uint8Array(30+name.length),v=new DataView(header.buffer),checksum=crc(file.data);long(v,0,0x04034b50);word(v,4,20);word(v,6,0x800);long(v,14,checksum);long(v,18,file.data.length);long(v,22,file.data.length);word(v,26,name.length);header.set(name,30);chunks.push(header,file.data);
 const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);long(cv,0,0x02014b50);word(cv,4,20);word(cv,6,20);word(cv,8,0x800);long(cv,16,checksum);long(cv,20,file.data.length);long(cv,24,file.data.length);word(cv,28,name.length);long(cv,42,offset);c.set(name,46);central.push(c);offset+=header.length+file.data.length;}
 const size=central.reduce((n,c)=>n+c.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);long(e,0,0x06054b50);word(e,8,files.length);word(e,10,files.length);long(e,12,size);long(e,16,offset);const out=new Uint8Array(offset+size+22);let at=0;for(const c of [...chunks,...central,end]){out.set(c,at);at+=c.length;}return out;
}
