import {z} from 'zod';
import {cleanExcerpt,DAY,emailAddress,safeProviderLink,senderAllowed,type Inbound,type MailboxProvider,type MailboxSettings} from './core.ts';

const gmail='https://gmail.googleapis.com/gmail/v1/users/me';
const graph='https://graph.microsoft.com/v1.0';
export const mailboxEndpoints={
  gmail:{authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scopes:'https://www.googleapis.com/auth/gmail.readonly'},
  outlook:{authorize:'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',token:'https://login.microsoftonline.com/common/oauth2/v2.0/token',scopes:'offline_access User.Read Mail.Read'},
} as const;
export type MailboxCredentials={clientId:string;clientSecret:string};
export class ProviderFailure extends Error {
  readonly status:number;
  constructor(status:number) {
    super('The provider request failed (HTTP '+status+').');
    this.status=status;
  }
}
const tokens=z.object({access_token:z.string().min(1).max(10_000),refresh_token:z.string().min(1).max(10_000).optional(),scope:z.string().max(700).optional()});
export async function exchangeMailboxToken(provider:MailboxProvider,credentials:MailboxCredentials,parameters:Record<string,string>,request:typeof fetch=fetch) {
  const response=await request(mailboxEndpoints[provider].token,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12_000),
    body:new URLSearchParams({client_id:credentials.clientId,client_secret:credentials.clientSecret,...parameters}),
  });
  if(!response.ok)throw new ProviderFailure(response.status);
  return tokens.parse(await response.json());
}
export async function mailboxAccount(provider:MailboxProvider,token:string,request:typeof fetch=fetch) {
  const fetchJson=api(token,request,provider);
  if(provider==='gmail')return z.object({emailAddress:z.string().email()}).parse(await fetchJson(gmail+'/profile')).emailAddress;
  const profile=z.object({mail:z.string().nullable().optional(),userPrincipalName:z.string()}).parse(await fetchJson(graph+'/me?$select=mail,userPrincipalName'));
  return z.string().email().parse(profile.mail||profile.userPrincipalName);
}
function api(token:string,request:typeof fetch,provider:MailboxProvider) {
  return async (url:string):Promise<unknown>=>{
    const response=await request(url,{
      headers:{Authorization:'Bearer '+token,...(provider==='outlook'?{Prefer:'IdType="ImmutableId", odata.maxpagesize=20'}:{})},
      redirect:'error',signal:AbortSignal.timeout(12_000),
    });
    if(!response.ok)throw new ProviderFailure(response.status);
    return response.json();
  };
}
export async function revokeGmail(token:string,request:typeof fetch=fetch) {
  const response=await request('https://oauth2.googleapis.com/revoke',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12_000),body:new URLSearchParams({token}),
  });
  if(!response.ok&&response.status!==400)throw new ProviderFailure(response.status);
}
const gmailCursor=z.object({mode:z.enum(['full','history']),base:z.string().min(1),page:z.string().optional()});
const gmailMessage=z.object({
  id:z.string(),threadId:z.string().default(''),labelIds:z.array(z.string()).default([]),
  internalDate:z.string(),snippet:z.string().default(''),
  payload:z.object({
    headers:z.array(z.object({name:z.string(),value:z.string()})).default([]),
    filename:z.string().optional(),
    parts:z.array(z.object({filename:z.string().optional(),parts:z.array(z.object({filename:z.string().optional()})).default([])})).default([]),
  }).default({headers:[],parts:[]}),
});
const historyEntries=z.object({
  nextPageToken:z.string().optional(),historyId:z.string(),history:z.array(z.object({
    messagesAdded:z.array(z.object({message:z.object({id:z.string()})})).default([]),
    messagesDeleted:z.array(z.object({message:z.object({id:z.string()})})).default([]),
    labelsAdded:z.array(z.object({message:z.object({id:z.string()})})).default([]),
    labelsRemoved:z.array(z.object({message:z.object({id:z.string()})})).default([]),
  })).default([]),
});
type Page={messages:Inbound[];removed:string[];cursor:string;more:boolean};
async function gmailPage(token:string,rawCursor:string,settings:MailboxSettings,now:number,account:string,request:typeof fetch):Promise<Page> {
  const get=api(token,request,'gmail');
  const selected=settings.folder||'INBOX';
  let cursor=rawCursor?gmailCursor.parse(JSON.parse(rawCursor)):null;
  let next:string|undefined;
  let ids:string[];
  let historyId:string;
  if(!cursor) {
    const profile=z.object({historyId:z.string()}).parse(await get(gmail+'/profile'));
    cursor={mode:'full',base:profile.historyId};
  }
  if(cursor.mode==='full'){
    const query=new URLSearchParams({labelIds:selected,maxResults:'20',q:'after:'+Math.floor((now-settings.days*DAY)/1000)});
    if(!settings.folder)query.set('q',query.get('q')+' -category:promotions -category:social');
    if(cursor.page)query.set('pageToken',cursor.page);
    const list=z.object({messages:z.array(z.object({id:z.string()})).default([]),nextPageToken:z.string().optional()})
      .parse(await get(gmail+'/messages?'+query));
    ids=list.messages.map(item=>item.id);
    next=list.nextPageToken;
    historyId=cursor.base;
  }else{
    const query=new URLSearchParams({startHistoryId:cursor.base,maxResults:'12'});
    if(cursor.page)query.set('pageToken',cursor.page);
    let list:z.infer<typeof historyEntries>;
    try{list=historyEntries.parse(await get(gmail+'/history?'+query));}
    catch(error){if(error instanceof ProviderFailure&&error.status===404)return gmailPage(token,'',settings,now,account,request);throw error;}
    ids=Array.from(new Set(list.history.flatMap(entry=>[...entry.messagesAdded,...entry.messagesDeleted,...entry.labelsAdded,...entry.labelsRemoved].map(item=>item.message.id))));
    next=list.nextPageToken;
    historyId=list.historyId;
  }
  const messages:Inbound[]=[];
  const removed:string[]=[];
  // Keep the number of simultaneous requests within Workers' connection limit.
  for(let index=0;index<ids.length;index+=4)await Promise.all(ids.slice(index,index+4).map(async id=>{
    const fields='id,threadId,labelIds,internalDate,snippet,payload(headers,filename,parts(filename,parts(filename)))';
    try{
      const item=gmailMessage.parse(await get(gmail+'/messages/'+encodeURIComponent(id)+'?'+new URLSearchParams({format:'full',fields})));
      const at=Number(item.internalDate);
      const sender=emailAddress(item.payload.headers.find(header=>header.name.toLowerCase()==='from')?.value||'');
      if(!item.labelIds.includes(selected)||item.labelIds.some(label=>label==='SPAM'||label==='TRASH'||(!settings.folder&&['CATEGORY_PROMOTIONS','CATEGORY_SOCIAL'].includes(label)))||at<now-settings.days*DAY||!senderAllowed(sender,settings)){
        removed.push(id);
        return;
      }
      const files=[item.payload.filename,...item.payload.parts.flatMap(part=>[part.filename,...part.parts.map(file=>file.filename)])];
      messages.push({providerId:id,thread:item.threadId,sender,at,subject:item.payload.headers.find(header=>header.name.toLowerCase()==='subject')?.value||'(No subject)',
        text:cleanExcerpt(item.snippet),attachments:files.filter((file):file is string=>!!file),url:'https://mail.google.com/mail/?authuser='+encodeURIComponent(account)+'#all/'+encodeURIComponent(item.threadId||id)});
    }catch(error){if(error instanceof ProviderFailure&&error.status===404){removed.push(id);return;}throw error;}
  }));
  return {messages,removed,more:!!next,cursor:JSON.stringify(next?{...cursor,page:next}:{mode:'history',base:historyId})};
}
const outlookPart=z.object({
  id:z.string(),'@removed':z.object({reason:z.string().optional()}).optional(),
  conversationId:z.string().optional(),subject:z.string().nullable().optional(),receivedDateTime:z.string().optional(),
  bodyPreview:z.string().nullable().optional(),webLink:z.string().optional(),hasAttachments:z.boolean().optional(),
  from:z.object({emailAddress:z.object({address:z.string().optional()}).optional()}).nullable().optional(),
});
function validatedDeltaLink(raw:string) {
  const url=new URL(raw);
  const folderDelta=/^\/v1\.0\/me\/mailfolders(?:\/[^/]+|\('[^'/]+'\))\/messages\/delta$/i;
  if(url.origin!=='https://graph.microsoft.com'||!folderDelta.test(url.pathname)||url.username||url.password)throw Error('invalid_delta_link');
  return url.href;
}
async function outlookPage(token:string,cursor:string,settings:MailboxSettings,now:number,request:typeof fetch):Promise<Page> {
  const folder=encodeURIComponent(settings.folder||'inbox');
  const query=new URLSearchParams({
    '$select':'id,conversationId,subject,receivedDateTime,from,bodyPreview,webLink,hasAttachments',
    '$filter':'receivedDateTime ge '+new Date(now-settings.days*DAY).toISOString(),
  });
  const get=api(token,request,'outlook');
  let payload:unknown;
  try{payload=await get(cursor?validatedDeltaLink(cursor):graph+'/me/mailFolders/'+folder+'/messages/delta?'+query);}
  catch(error){if(cursor&&error instanceof ProviderFailure&&[404,410].includes(error.status))return outlookPage(token,'',settings,now,request);throw error;}
  const data=z.object({value:z.array(outlookPart),'@odata.nextLink':z.string().optional(),'@odata.deltaLink':z.string().optional()}).parse(payload);
  const removed:string[]=[];
  const messages:Inbound[]=[];
  for(const item of data.value){
    const sender=emailAddress(item.from?.emailAddress?.address||'');
    const at=Date.parse(item.receivedDateTime||'');
    if(item['@removed']||!Number.isFinite(at)||at<now-settings.days*DAY||!senderAllowed(sender,settings)){
      removed.push(item.id);
      continue;
    }
    let attachments:string[]=[];
    if(item.hasAttachments){
      try{
        attachments=z.object({value:z.array(z.object({name:z.string()}))})
          .parse(await get(graph+'/me/messages/'+encodeURIComponent(item.id)+'/attachments?$select=name&$top=20')).value.map(file=>file.name);
      }catch(error){if(!(error instanceof ProviderFailure&&[403,404].includes(error.status)))throw error;}
    }
    messages.push({providerId:item.id,thread:item.conversationId||'',sender,at,subject:item.subject||'(No subject)',text:cleanExcerpt(item.bodyPreview||''),
      attachments,url:safeProviderLink('outlook',item.webLink||'')});
  }
  const next=data['@odata.nextLink']||data['@odata.deltaLink'];
  if(!next)throw Error('missing_delta_cursor');
  return {messages,removed,cursor:validatedDeltaLink(next),more:!!data['@odata.nextLink']};
}
export function readMailboxPage(provider:MailboxProvider,token:string,cursor:string,settings:MailboxSettings,now:number,account:string,request:typeof fetch=fetch) {
  return provider==='gmail'?gmailPage(token,cursor,settings,now,account,request):outlookPage(token,cursor,settings,now,request);
}
