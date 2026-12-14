'use client';
import {afterMount} from './after-mount';

import {useEffect, useRef, useState} from 'react';
import {Camera, FileUp, ShieldCheck} from 'lucide-react';
import {readDocumentQr} from '../lib/read-document-qr';
import {digestDocument, verifyDocumentCode, type SignatureResult} from '../lib/document-signatures';

const messages:Record<SignatureResult['status'],string> = {
  unrecognised:'This code uses another format. Use the issuing organisation’s verifier.',
  'unknown-issuer':'This signing key has not been enrolled with SIMA. Check with the issuer.',
  invalid:'Signature or signed details are invalid. Ask the issuer for a fresh original.',
  expired:'This signature has expired. Ask the issuer for a current document.',
  unavailable:'Signature verification is unavailable in this browser. Open SIMA over HTTPS or use the issuer’s verifier.',
  signed:'Issuer signature verified. Select the original digital file to compare its contents.',
  match:'Issuer signature verified. The selected file matches the signed original byte for byte.',
  mismatch:'The selected file differs from the signed original. Ask the issuer for the original digital file.',
};

export function SignedDocumentScanner({initialFile}:{initialFile?:File|null}){
  const [code,setCode]=useState('');
  const [file,setFile]=useState<File|null>(null);
  const [result,setResult]=useState<SignatureResult|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef(0);
  const latestCode=useRef('');
  async function verify(raw:string, original:File|null, sequence:number){
    const verdict=await verifyDocumentCode(raw,original ? await digestDocument(original) : undefined);
    if(request.current===sequence)setResult(verdict);
  }
  async function scan(picture:File, original:File|null){
    const sequence=++request.current;
    latestCode.current='';setResult(null);setCode('');setMessage('Reading QR code…');setBusy(true);
    try {
      const raw=await readDocumentQr(picture);
      if(sequence!==request.current)return;
      if(!raw){setMessage('No QR found. Try a closer, well-lit photo of the whole code.');return;}
      latestCode.current=raw;setCode(raw);setMessage('');
      await verify(raw,original,sequence);
    }catch(error){if(sequence===request.current)setMessage(error instanceof Error?error.message:'The image could not be read.');}
    finally{if(sequence===request.current)setBusy(false);}
  }
  useEffect(()=>afterMount(()=>{
    latestCode.current='';setFile(null);setCode('');setResult(null);setBusy(false);setMessage('');
    if(initialFile && (initialFile.type.startsWith('image/')||/\.(?:png|jpe?g|webp)$/i.test(initialFile.name)))void scan(initialFile,null);
    else if(initialFile){setFile(initialFile);setMessage('Original selected. Photograph the QR or upload a cropped image of its page.');}
  },()=>{request.current++;}),[initialFile]);
  async function compare(original:File|null){
    setFile(original);const raw=latestCode.current;
    if(!raw)return;
    const sequence=++request.current;
    setResult(null);setMessage('');setBusy(true);
    try{await verify(raw,original,sequence);}
    catch(error){if(sequence===request.current)setMessage(error instanceof Error?error.message:'Could not compare the original file.');}
    finally{if(sequence===request.current)setBusy(false);}
  }
  return <section className="panel form-panel signed-document-scanner">
    <header><span className="eyebrow">DOCUMENT AUTHENTICITY</span><h2><ShieldCheck size={22}/> Check a signed QR</h2><p>Scan the issuer’s code. To check for changes, compare the original digital document. Your files stay on this device.</p></header>
    <div className="button-row">
      <label className="btn"><Camera size={17}/> Take a QR photo<input aria-label="Take a QR photo" type="file" accept="image/*" capture="environment" onChange={e=>{const image=e.target.files?.[0];e.target.value='';if(image)void scan(image,file);}}/></label>
      <label className="btn"><FileUp size={17}/> Choose a QR image<input aria-label="Choose a QR image" type="file" accept="image/*" onChange={e=>{const image=e.target.files?.[0];e.target.value='';if(image)void scan(image,file);}}/></label>
    </div>
    <p className="muted">For a PDF, choose an image of the page containing the code. Keep the original PDF for comparison.</p>
    {(code.startsWith('SIMA-DOC:')||file)&&<label className="field"><span>Original digital file to compare {file?'· '+file.name:''}</span><input type="file" disabled={busy} onChange={e=>{const original=e.target.files?.[0];if(original)void compare(original);e.target.value='';}}/></label>}
    <div role="status" aria-live="polite">{message&&<p>{message}</p>}{result&&<div className="suite-notice"><strong>{messages[result.status]}</strong>{'issuer' in result&&<p>{result.issuer} · {result.id}</p>}</div>}</div>
    <details open={result?.status==='unrecognised'||result?.status==='unknown-issuer'?true:undefined}><summary>Check a bank-issued document</summary><p>For a Capitec payment notice, statement or account confirmation, open the official verifier and compare its details with the document. Confirm incoming money in your receiving account.</p>
      <div className="button-row"><a className="btn" href="https://www.capitecbank.co.za/verify-authenticity/" target="_blank" rel="noreferrer">Verify with Capitec ↗</a><a className="btn" href="https://www.skyqr.co.za/consumers" target="_blank" rel="noreferrer">SkyQR scanner ↗</a></div></details>
    <details><summary>For issuers and API integrators</summary><p>The SIMA verification API checks registered issuer signatures. Issuers can also enrol with SkyQR for their bank or enterprise document format.</p><div className="button-row"><a className="btn" href="/document-verification-api.txt">SIMA API guide</a><a className="btn" href="https://www.skyqr.co.za/businesses" target="_blank" rel="noreferrer">SkyQR for issuers ↗</a></div></details>
  </section>;
}
