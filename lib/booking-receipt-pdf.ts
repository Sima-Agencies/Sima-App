type Receipt={id:string;startAt:string;endAt:string;name:string;email:string;phone:string;service:string};
type Business={name:string;logo:string;location:string;primary:string;accent:string};
const encoder=new TextEncoder();
const bytes=(value:string)=>encoder.encode(value);

export function jpegPdf(jpeg:Uint8Array,width:number,height:number){
 const parts:Uint8Array[]=[],offsets=[0];let size=0;
 const add=(value:Uint8Array|string)=>{const part=typeof value==='string'?bytes(value):value;parts.push(part);size+=part.length};
 const object=(id:number,value:string|Uint8Array)=>{offsets[id]=size;add(`${id} 0 obj\n`);add(value);add('\nendobj\n')};
 add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');
 object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');
 const commands=bytes('q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n');
 object(4,`<< /Length ${commands.length} >>\nstream\n${new TextDecoder().decode(commands)}endstream`);
 offsets[5]=size;add(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);add(jpeg);add('\nendstream\nendobj\n');
 const xref=size;add('xref\n0 6\n0000000000 65535 f \n');
 for(let id=1;id<=5;id++)add(String(offsets[id]).padStart(10,'0')+' 00000 n \n');
 add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 const result=new Uint8Array(size);let at=0;for(const part of parts){result.set(part,at);at+=part.length}return result;
}

async function logoImage(source:string){
 if(!source)return null;
 return new Promise<HTMLImageElement|null>(resolve=>{
  const image=new Image(),timer=setTimeout(()=>resolve(null),3000);
  image.crossOrigin='anonymous';image.onload=()=>{clearTimeout(timer);resolve(image)};image.onerror=()=>{clearTimeout(timer);resolve(null)};image.src=source;
 });
}

export async function bookingReceiptPdf(receipt:Receipt,business:Business){
 const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=1754;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('This browser cannot create a PDF receipt.');
 const primary=/^#[a-f\d]{6}$/i.test(business.primary)?business.primary:'#513b68';
 const accent=/^#[a-f\d]{6}$/i.test(business.accent)?business.accent:'#d6fa28';
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle=primary;ctx.fillRect(0,0,1240,230);
 ctx.fillStyle=accent;ctx.fillRect(0,224,1240,7);
 const logo=await logoImage(business.logo);
 if(logo)try{const ratio=Math.min(170/logo.width,125/logo.height);ctx.drawImage(logo,80,48,logo.width*ratio,logo.height*ratio)}catch{/* Keep a text-only brand if the image cannot be drawn. */}
 ctx.fillStyle='#fff';ctx.font='bold 45px Arial';ctx.fillText('BOOKING CONFIRMED',logo?310:80,112,850);
 ctx.font='29px Arial';ctx.fillText(business.name||'Business booking',logo?310:80,158,850);
 ctx.fillStyle='#30253a';ctx.font='bold 58px Arial';ctx.fillText('Your booking receipt',80,355,1080);
 ctx.font='27px Arial';ctx.fillStyle='#6b6174';ctx.fillText('Reference '+receipt.id.slice(0,8).toUpperCase(),80,410);
 const when=new Date(receipt.startAt+':00+02:00').toLocaleDateString('en-ZA',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Johannesburg'});
 const rows:[string,string][]=[['Date',when],['Time',receipt.startAt.slice(11)+'–'+receipt.endAt.slice(11)+' (South Africa)'],['Service',receipt.service],['Location',business.location||'Confirm the location with the business'],['Booked for',receipt.name],['Contact',receipt.email||receipt.phone]];
 let y=510;
 for(const [label,value] of rows){
  ctx.fillStyle='#eee8f4';ctx.fillRect(80,y-45,1080,1);
  ctx.fillStyle=primary;ctx.font='bold 27px Arial';ctx.fillText(label.toUpperCase(),80,y,980);
  ctx.fillStyle='#30253a';ctx.font='31px Arial';
  const words=value.split(/\s+/);let line='';const lines:string[]=[];
  for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>1050&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);
  for(const text of lines.slice(0,3)){y+=46;ctx.fillText(text,80,y,1050)}
  y+=78;
 }
 ctx.fillStyle='#f4f0f8';ctx.fillRect(80,1475,1080,165);
 ctx.fillStyle=primary;ctx.font='bold 29px Arial';ctx.fillText('Need to change your booking?',110,1530);
 ctx.fillStyle='#30253a';ctx.font='25px Arial';ctx.fillText('Contact the business directly and quote your reference number.',110,1580,1000);
 ctx.font='22px Arial';ctx.fillStyle='#6b6174';ctx.fillText('Powered by SIMA Business Hub',80,1705);
 const jpeg=await new Promise<Uint8Array>((resolve,reject)=>canvas.toBlob(async blob=>blob?resolve(new Uint8Array(await blob.arrayBuffer())):reject(Error('Could not create the receipt image.')),'image/jpeg',.9));
 const pdf=jpegPdf(jpeg,canvas.width,canvas.height);
 return new Blob([pdf as BlobPart],{type:'application/pdf'});
}
