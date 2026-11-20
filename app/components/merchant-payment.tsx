'use client';

import {useState} from 'react';
import {CreditCard, ExternalLink, QrCode} from 'lucide-react';
import {merchantCheckoutUrl} from '../lib/merchant-checkout';
import {createQrDataUrl} from './media-tools';

export function MerchantPayment({totalCents,reference}:{
 totalCents:number; reference:string;
}) {
 const [page,setPage]=useState('');
 const [qr,setQR]=useState<{url:string;image:string}|null>(null);
 const [message,setMessage]=useState('');
 const url=merchantCheckoutUrl(page,totalCents,reference);
 
 async function showQR(){
  if(!url)return;
  try {
   const data=await createQrDataUrl(url);
   setQR({url,image:data});
  }catch{setMessage('Could not create the QR code. Open or share the checkout link instead.');}
 }
 async function share(){
  if(!url)return;
  try{
   if(navigator.share)await navigator.share({title:'Pay for sale '+reference,url});
   else await navigator.clipboard.writeText(url);
   if(!navigator.share)setMessage('Checkout link copied.');
  }catch(error){
   if(!(error instanceof DOMException && error.name==='AbortError'))setMessage('Use Open checkout to share the payment page from your browser.');
  }
 }
 return <details className="merchant-pay">
  <summary><CreditCard size={17}/> Take a phone payment</summary>
  <p><b>{reference} · R {(totalCents/100).toFixed(2)}</b></p>
  <p>Use a payment page from your own merchant account. Your provider pays your business directly.</p>
  <label>Yoco or Paystack payment page
   <input type="url" autoCapitalize="none" autoCorrect="off" maxLength={500} placeholder="https://pay.yoco.com/your-business" value={page} onChange={event=>{setPage(event.target.value);setMessage('');setQR(null);}}/>
  </label>
  {page&&!url&&<p role="status">Enter a standard Yoco payment page or Paystack Payment Page with no extra parameters.</p>}
  {url&&<><p>{url.startsWith('https://pay.yoco.com/')?'The sale total and reference are prefilled on Yoco.':'Set the exact sale amount on the Paystack page before sharing it.'} Check the amount in your provider dashboard before confirming the sale.</p>
   <div className="button-row">
    <a className="btn" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/>Open checkout</a>
    <button type="button" className="btn" onClick={()=>void share()}>Share checkout</button>
    <button type="button" className="btn" onClick={()=>void showQR()}><QrCode size={15}/>Show QR</button>
   </div>
   {qr?.url===url&&qr&&<img width={160} height={160} src={qr.image} alt="Scan to open the merchant’s checkout"/>}
  </>}
  {message&&<p role="status">{message}</p>}
  <p>For contactless card taps, open your payment provider’s Tap to Pay app and enter the sale total. Confirm the payment in the provider app before marking it received here.</p>
 </details>;
}
