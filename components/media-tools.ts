'use client';

const supportedTypes = new Set(['image/png','image/jpeg','image/webp']);
const maxSourceBytes = 12_000_000;
const maxLayerLength = 420_000;

function canvasWithContext(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', {willReadFrequently:true});
  if (!context) throw new Error('Image editing is unavailable in this browser.');
  return {canvas,context};
}

/** Builds a high-contrast QR with a four-module quiet zone and integer module sizes. */
export async function createQrDataUrl(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  if (!text.trim() || encoded.length > 1200) throw new Error('Enter QR text of up to 1,200 UTF-8 bytes.');
  const {default: createQr} = await import('qrcode-generator');
  const qr = createQr(0,'M');
  // Byte mode accepts an eight-bit string. Encode Unicode before giving it to the encoder.
  qr.addData(String.fromCharCode(...encoded),'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const unit = Math.max(4, Math.floor(600 / (count + 8)));
  const side = (count + 8) * unit;
  const {canvas,context} = canvasWithContext(side,side);
  context.fillStyle = '#ffffff';
  context.fillRect(0,0,side,side);
  context.fillStyle = '#000000';
  for (let row=0; row<count; row++) {
    for (let col=0; col<count; col++) {
      if (qr.isDark(row,col)) context.fillRect((4+col)*unit,(4+row)*unit,unit,unit);
    }
  }
  return canvas.toDataURL('image/png');
}

/** Flood-fills only pixels connected to an edge and similar to the predominant edge colour. */
function eraseBackground(pixels: Uint8ClampedArray,width: number,height: number,tolerance: number) {
  const count = width*height;
  const queue = new Uint32Array(count);
  const visited = new Uint8Array(count);
  const bins = new Map<number,{count:number;r:number;g:number;b:number}>();
  function border(visit:(index:number)=>void) {
    for (let x=0;x<width;x++) {
      visit(x);
      if (height>1) visit((height-1)*width+x);
    }
    for (let y=1;y<height-1;y++) {
      visit(y*width);
      if (width>1) visit(y*width+width-1);
    }
  }
  border(index=>{
    const at=index*4;
    if (pixels[at+3]<128) return;
    const r=pixels[at],g=pixels[at+1],b=pixels[at+2];
    const key=(r>>4)*256+(g>>4)*16+(b>>4);
    const bin=bins.get(key)||{count:0,r:0,g:0,b:0};
    bin.count++;bin.r+=r;bin.g+=g;bin.b+=b;
    bins.set(key,bin);
  });
  let dominant:{count:number;r:number;g:number;b:number}|undefined;
  for (const bin of bins.values()) if (!dominant||bin.count>dominant.count) dominant=bin;
  if (!dominant) return;
  const divisor=dominant.count;
  const ref=[dominant.r,dominant.g,dominant.b].map(value=>value/divisor);
  let head=0,tail=0;
  function enqueue(index:number) {
    if (visited[index]) return;
    visited[index]=1;
    const at=index*4;
    if (pixels[at+3]!==0 && Math.max(Math.abs(pixels[at]-ref[0]),Math.abs(pixels[at+1]-ref[1]),Math.abs(pixels[at+2]-ref[2]))>tolerance) return;
    queue[tail++]=index;
    pixels[at+3]=0;
  }
  border(enqueue);
  while(head<tail) {
    const p=queue[head++], x=p%width;
    if(x>0)enqueue(p-1);
    if(x<width-1)enqueue(p+1);
    if(p>=width)enqueue(p-width);
    if(p<count-width)enqueue(p+width);
  }
}

export async function removeImageBackground(source: Blob|string,tolerance=32): Promise<string> {
  if (!Number.isFinite(tolerance)||tolerance<0||tolerance>255) throw new Error('Use a background tolerance from 0 to 255.');
  const blob=typeof source!=='string';
  if (blob && (!supportedTypes.has(source.type)||source.size>maxSourceBytes)) throw new Error('Choose a JPG, PNG or WebP under 12 MB.');
  if (!blob && !(/^data:image\/(?:png|jpeg|webp);base64,/i.test(source)&&source.length<maxSourceBytes*4/3+100) &&
      !/^\/assets\/[a-z\d_-]+\.(png|jpe?g|webp)$/i.test(source)) throw new Error('Choose an image from this design or device.');
  const url=blob ? URL.createObjectURL(source) : source;
  try {
    const image=new Image();image.src=url;
    try {await image.decode();} catch {throw new Error('The image could not be opened. Try a JPG, PNG or WebP.');}
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>64_000_000) throw new Error('Choose an image smaller than 64 megapixels.');
    const scale=Math.min(1,1400/Math.max(image.naturalWidth,image.naturalHeight));
    const width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));
    const {canvas,context}=canvasWithContext(width,height);
    context.drawImage(image,0,0,width,height);
    const frame=context.getImageData(0,0,width,height);
    eraseBackground(frame.data,width,height,tolerance);
    context.putImageData(frame,0,0);
    let target=canvas;
    for (;;) {
      const png=target.toDataURL('image/png');
      if (png.length<=maxLayerLength && png.startsWith('data:image/png;base64,')) return png;
      if(Math.max(target.width,target.height)<=192) throw new Error('This image is too large to save. Crop the image and try again.');
      const smaller=canvasWithContext(Math.max(1,Math.round(target.width*.75)),Math.max(1,Math.round(target.height*.75)));
      smaller.context.drawImage(canvas,0,0,smaller.canvas.width,smaller.canvas.height);
      target=smaller.canvas;
    }
  } finally {if(blob)URL.revokeObjectURL(url);}
}
