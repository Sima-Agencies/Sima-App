import {z} from 'zod';
import {cleanExcerpt,type Inbound} from './core.ts';

const phone=z.string().regex(/^\d{7,20}$/);
export const whatsappSetup=z.object({phoneNumberId:phone,wabaId:phone,token:z.string().min(15).max(4000)});
const webhook=z.object({
  object:z.literal('whatsapp_business_account'),
  entry:z.array(z.object({
    id:phone,
    changes:z.array(z.object({
      field:z.string(),
      value:z.object({
        metadata:z.object({phone_number_id:phone}).optional(),
        messages:z.array(z.object({
          id:z.string().min(1).max(300),from:phone,timestamp:z.string().regex(/^\d{9,12}$/),type:z.string().max(30),
          text:z.object({body:z.string().max(20_000)}).optional(),
          audio:z.object({id:z.string().max(120)}).optional(),
          image:z.object({id:z.string().max(120),caption:z.string().max(2500).optional()}).optional(),
          document:z.object({id:z.string().max(120),filename:z.string().max(250).optional(),caption:z.string().max(2500).optional()}).optional(),
          button:z.object({text:z.string().max(250)}).optional(),
          interactive:z.object({button_reply:z.object({title:z.string().max(250)}).optional(),list_reply:z.object({title:z.string().max(250)}).optional()}).optional(),
        })).max(100).default([]),
      }),
    })).max(50),
  })).max(25),
});
export type WhatsAppItem={phoneNumberId:string;wabaId:string;message:Inbound;preference:boolean|null};
export function parseWhatsAppPayload(body:unknown,now:number):WhatsAppItem[] {
  return webhook.parse(body).entry.flatMap(entry=>entry.changes.flatMap(change=>{
    const phoneNumberId=change.value.metadata?.phone_number_id;
    if(change.field!=='messages'||!phoneNumberId)return [];
    return change.value.messages.flatMap(item=>{
      const at=Number(item.timestamp)*1000;
      if(at<now-30*86_400_000||at>now+300_000)return [];
      const text=cleanExcerpt(item.text?.body||item.image?.caption||item.document?.caption||item.button?.text||item.interactive?.button_reply?.title||item.interactive?.list_reply?.title||'');
      const media=item.audio?.id||item.image?.id||item.document?.id||'';
      if(!text&&!media)return [];
      const option=text.trim().toUpperCase();
      return [{phoneNumberId,wabaId:entry.id,preference:option==='STOP'?false:option==='START'?true:null,message:{
        providerId:item.id,thread:item.from,sender:'+'+item.from,at,subject:item.type==='audio'?'Voice note':item.type==='image'?'Image':item.type==='document'?'Document':'WhatsApp message',
        text,attachments:item.document?.filename?[item.document.filename]:[],media,url:'',
      }}];
    });
  }));
}
export function metaApi(version:string|undefined) {
  return 'https://graph.facebook.com/'+(/^v\d{1,3}\.\d$/.test(version||'')?version:'v23.0');
}
export async function verifyWhatsAppNumber(input:z.infer<typeof whatsappSetup>,version?:string,request:typeof fetch=fetch) {
  const response=await request(metaApi(version)+'/'+input.wabaId+'/phone_numbers?fields=id,display_phone_number&limit=100',{
    headers:{Authorization:'Bearer '+input.token},redirect:'error',signal:AbortSignal.timeout(12_000),
  });
  if(!response.ok)throw Error('whatsapp_access');
  const result=z.object({data:z.array(z.object({id:phone,display_phone_number:z.string().max(60).optional()}))}).parse(await response.json());
  const match=result.data.find(item=>item.id===input.phoneNumberId);
  if(!match)throw Error('whatsapp_number_not_found');
  return match.display_phone_number||'';
}
