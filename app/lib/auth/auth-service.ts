// Business rules for sign-in and registration. No HTTP concerns here.
import {env} from 'cloudflare:workers';
import {accountRepository} from './account-repository';
import {createSession,passwordRecord,verifyMaster,verifyPassword} from '../native-login';
import {emptyWorkspace} from '../workspace';
import {BUSINESS_HOME} from '../login-destination';
import type {z} from 'zod';
import type {signupSchema} from '../signup';

type Signup=z.infer<typeof signupSchema>;
export type SessionResult={cookie:string;url:string};

const sameEmail=(a:string|undefined,b:string)=>a?.toLowerCase()===b;

export async function loginWithPassword(email:string,password:string):Promise<SessionResult|null>{
  if(sameEmail(env.SIMA_MASTER_EMAIL,email)){
    if(!await verifyMaster(password))return null;
    return {cookie:await createSession(email,'SIMA Administrator','sima-master-administrator'),url:BUSINESS_HOME};
  }
  const account=await accountRepository.findLoginByEmail(email);
  if(!account||!await verifyPassword(password,account.password_hash))return null;
  return {cookie:await createSession(email,account.name,account.id,false),url:BUSINESS_HOME};
}

export type RegisterResult={ok:true;session:SessionResult}|{ok:false;reason:'unavailable'};

export async function registerAccount(input:Signup):Promise<RegisterResult>{
  const reserved=[env.SIMA_MASTER_EMAIL,env.SIMA_ADMIN_EMAIL].some(e=>sameEmail(e,input.email));
  if(reserved||await accountRepository.emailRegistered(input.email))return {ok:false,reason:'unavailable'};
  const id='password:'+crypto.randomUUID(),at=new Date().toISOString(),workspace=emptyWorkspace();
  workspace.brand={...workspace.brand,business:input.business,email:input.email};
  workspace.members=[{id:crypto.randomUUID(),name:input.name,email:input.email,role:'Business owner'}];
  await accountRepository.createWithWorkspace({id,email:input.email,name:input.name,passwordHash:await passwordRecord(input.password),workspaceJson:JSON.stringify(workspace),at});
  return {ok:true,session:{cookie:await createSession(input.email,input.name,id,false),url:BUSINESS_HOME}};
}
