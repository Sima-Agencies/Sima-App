// Model layer: all SQL for sign-in accounts lives here.
import {env} from 'cloudflare:workers';

export type LoginAccount={id:string;name:string;password_hash:string};
const db=()=>env.DB!;

export const accountRepository={
  findLoginByEmail(email:string){
    return db().prepare('SELECT id,name,password_hash FROM sima_login_accounts WHERE email=?').bind(email).first<LoginAccount>();
  },
  async emailRegistered(email:string){
    return !!await db().prepare('SELECT id FROM sima_hub_users WHERE lower(email)=? LIMIT 1').bind(email).first();
  },
  createWithWorkspace(a:{id:string;email:string;name:string;passwordHash:string;workspaceJson:string;at:string}){
    return db().batch([
      db().prepare('INSERT INTO sima_login_accounts(id,email,name,password_hash,email_verified,created_at) VALUES(?,?,?,?,0,?)').bind(a.id,a.email,a.name,a.passwordHash,a.at),
      db().prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').bind(a.id,a.workspaceJson,a.at),
    ]);
  },
};
