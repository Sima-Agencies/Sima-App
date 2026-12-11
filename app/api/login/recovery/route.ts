import {env} from 'cloudflare:workers';
import {z} from 'zod';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {hash,passwordRecord,randomToken,throttle} from '../../../../lib/native-login';
import {isSameOrigin,readBoundedJson} from '../../../../lib/request-security';
import {emailSender} from '../../../../lib/email-delivery';

const inputSchema=z.object({action:z.enum(['request-reset','request-verification','reset','verify']),email:z.string().email().max(254).optional(),token:z.string().regex(/^[a-f0-9]{64}$/).optional(),password:z.string().min(12).max(128).optional()});
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 if(!isSameOrigin(request))return json({error:'Open the SIMA account page to continue.'},403);
 try{
  if(!env.DB||!await throttle(request))return json({error:'Please wait before trying again.'},429);
  const input=inputSchema.parse(await readBoundedJson(request,4096)),db=env.DB;
  if(input.action==='request-reset'||input.action==='request-verification'){
   const sender=emailSender();if(!sender)return json({error:'Email delivery is not configured yet. Contact SIMA support for account recovery.'},503);
   let account:{id:string;email:string}|null=null;
   if(input.action==='request-verification'){
    const user=await getChatGPTUser();if(!user)return json({error:'Sign in to verify your email.'},401);
    account=await db.prepare('SELECT id,email FROM sima_login_accounts WHERE id=? AND email_verified=0').bind(user.userId).first();
   }else if(input.email){account=await db.prepare('SELECT id,email FROM sima_login_accounts WHERE lower(email)=?').bind(input.email.trim().toLowerCase()).first();}
   else return json({error:'Enter your email address.'},400);
   if(account){
    const purpose=input.action==='request-reset'?'reset':'verify',token=randomToken(),tokenHash=await hash(token);
    await db.batch([db.prepare('DELETE FROM sima_account_tokens WHERE account_id=? AND purpose=?').bind(account.id,purpose),db.prepare('INSERT INTO sima_account_tokens(token_hash,account_id,purpose,expires_at) VALUES(?,?,?,?)').bind(tokenHash,account.id,purpose,Date.now()+3600000)]);
    const link=new URL('/account-recovery',request.url);link.searchParams.set('action',purpose);link.hash=token;
    try{await sender.send({to:account.email,subject:purpose==='reset'?'Reset your SIMA password':'Verify your SIMA email',text:`${purpose==='reset'?'Choose a new password':'Verify your email address'} using this link:\n\n${link.href}\n\nThis link expires in one hour and works once. If you did not request it, ignore this email.`});}
    catch(error){await db.prepare('DELETE FROM sima_account_tokens WHERE token_hash=?').bind(tokenHash).run();throw error;}
   }
   return json({message:input.action==='request-reset'?'If this email has a password account, a recovery link has been sent.':'If verification is needed, a link has been sent to your account email.'});
  }
  if(!input.token)return json({error:'This link is invalid or expired. Request another link.'},400);
  const tokenHash=await hash(input.token),purpose=input.action==='reset'?'reset':'verify';
  const valid=await db.prepare('SELECT account_id FROM sima_account_tokens WHERE token_hash=? AND purpose=? AND expires_at>?').bind(tokenHash,purpose,Date.now()).first<{account_id:string}>();
  if(!valid)return json({error:'This link is invalid or expired. Request another link.'},400);
  if(purpose==='reset'&&!input.password)return json({error:'Use a password of at least 12 characters.'},400);
  const record=purpose==='reset'?await passwordRecord(input.password!):'';
  const predicate='EXISTS(SELECT 1 FROM sima_account_tokens WHERE token_hash=? AND purpose=? AND expires_at>?)';
  const changes=await db.batch([
   db.prepare(purpose==='reset'?`UPDATE sima_login_accounts SET password_hash=? WHERE id=? AND ${predicate}`:`UPDATE sima_login_accounts SET email_verified=1 WHERE id=? AND ${predicate}`).bind(...(purpose==='reset'?[record,valid.account_id,tokenHash,purpose,Date.now()]:[valid.account_id,tokenHash,purpose,Date.now()])),
   db.prepare(`DELETE FROM sima_login_sessions WHERE user_id=? AND ?='reset' AND ${predicate}`).bind(valid.account_id,purpose,tokenHash,purpose,Date.now()),
   db.prepare('DELETE FROM sima_account_tokens WHERE token_hash=?').bind(tokenHash),
  ]);
  if(!changes[0].meta.changes)return json({error:'This link has already been used. Request another link.'},400);
  return json({message:purpose==='reset'?'Password updated. Sign in with your new password.':'Email verified. You can return to your workspace.'});
 }catch{return json({error:'Unable to complete this request. Check the details and try again.'},400);}
}
