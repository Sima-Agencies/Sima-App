'use client';
import {useEffect,useRef,useState} from 'react';
import {Camera,ScanLine,X} from 'lucide-react';
type ScanResult={rawValue:string};
type Detector={detect:(video:HTMLVideoElement)=>Promise<ScanResult[]>};
type CameraControls={stop:()=>void};
type ZxingModule={BrowserMultiFormatReader:new()=>{decodeFromConstraints:(constraints:MediaStreamConstraints,video:HTMLVideoElement,callback:(result:{getText:()=>string}|undefined,error:unknown,controls:CameraControls)=>void)=>Promise<CameraControls>}};
export function BarcodeScanner({onCode,disabled}:{onCode:(code:string)=>void;disabled?:boolean}){
 const [open,setOpen]=useState(false),[message,setMessage]=useState(''),[manual,setManual]=useState('');
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onCode);
 useEffect(()=>{callback.current=onCode},[onCode]);
 useEffect(()=>{if(!open)return;let ended=false,stream:MediaStream|undefined,controls:CameraControls|undefined,timer:ReturnType<typeof setTimeout>|undefined;
 const stop=()=>{ended=true;if(timer)clearTimeout(timer);controls?.stop();stream?.getTracks().forEach(t=>t.stop());if(video.current){const source=video.current.srcObject as MediaStream|null;source?.getTracks().forEach(t=>t.stop());video.current.srcObject=null;}};
 const found=(text:string)=>{if(ended||!text.trim())return;stop();callback.current(text.trim());setOpen(false);setMessage('Barcode read. Check the selected item and quantity before adding it.');};
 async function start(){try{
  if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)throw Error('Camera scanning needs HTTPS and camera access. You can enter the barcode below.');
  const native=(window as unknown as {BarcodeDetector?:new(options:{formats:string[]})=>Detector}).BarcodeDetector;
  if(native){stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});if(ended){stream.getTracks().forEach(t=>t.stop());return;}if(!video.current)return;video.current.srcObject=stream;await video.current.play();const detector=new native({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf','qr_code']});const tick=async()=>{if(ended||!video.current)return;try{const codes=await detector.detect(video.current);if(codes[0]?.rawValue){found(codes[0].rawValue);return;}}catch{/* The next camera frame may be decodable. */}if(!ended)timer=setTimeout(tick,220);};void tick();}
  else{const source='https://esm.sh/@zxing/browser@0.1.5?bundle';const zxing=await import(/* @vite-ignore */ source) as ZxingModule;if(ended)return;const reader=new zxing.BrowserMultiFormatReader();controls=await reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'}}},video.current!,result=>{if(result)found(result.getText());});if(ended)controls.stop();}
  if(!ended)setMessage('Point the camera at the item’s barcode.');
 }catch(error){if(!ended){stop();setOpen(false);setMessage(error instanceof Error?error.message:'Unable to use the camera. Enter the barcode instead.');}}}
 void start();return stop;},[open]);
 return <div className="barcode-capture"><div className="barcode-manual"><label className="field"><span>Barcode / SKU</span><input value={manual} maxLength={80} placeholder="Scan, type, or use a USB scanner" onChange={e=>setManual(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(manual.trim()){onCode(manual.trim());setManual('');}}}}/></label><button type="button" className="btn" disabled={disabled||!manual.trim()} onClick={()=>{onCode(manual.trim());setManual('');}}><ScanLine size={16}/>Find item</button><button type="button" className="btn primary" disabled={disabled||open} onClick={()=>{setMessage('Opening camera…');setOpen(true);}}><Camera size={16}/>Scan barcode</button></div>{open&&<section className="barcode-camera" aria-label="Barcode camera"><video ref={video} autoPlay playsInline muted aria-label="Live barcode preview"/><button className="btn" type="button" onClick={()=>setOpen(false)}><X size={16}/>Close camera</button><p>Keep the barcode inside the camera view. Camera frames are processed on this device.</p></section>}{message&&<p className="muted" role="status">{message}</p>}</div>;
}
