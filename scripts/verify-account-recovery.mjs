import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';

const base=process.env.SIMA_TEST_ORIGIN||'http://127.0.0.1:5178';
const find=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?find(join(dir,entry.name)):[join(dir,entry.name)]);
const file=find('.wrangler/state/v3/d1').find(path=>path.endsWith('.sqlite')&&!path.endsWith('metadata.sqlite'));
assert.ok(file,'Initialize local D1 first');
const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=10000');
const id='password:recovery-test-'+crypto.randomUUID(),email=crypto.randomUUID()+'@example.test';
const post=(data,origin=base)=>fetch(base+'/api/login/recovery',{method:'POST',headers:{origin,'Content-Type':'application/json','cf-connecting-ip':crypto.randomUUID()},body:JSON.stringify(data)});
const issue=(purpose,expires=Date.now()+60000)=>{const token=randomBytes(32).toString('hex'),hashed=createHash('sha256').update(token).digest('hex');db.prepare('INSERT INTO sima_account_tokens VALUES(?,?,?,?)').run(hashed,id,purpose,expires);return token};
try{
 db.prepare('INSERT INTO sima_login_accounts VALUES(?,?,?,?,0,?)').run(id,email,'Test account','not-a-real-password',new Date().toISOString());
 assert.equal((await post({action:'verify',token:'0'.repeat(64)},'https://other.example')).status,403,'reject cross-origin account changes');
 assert.equal((await post({action:'reset',token:'0'.repeat(64),password:'long-enough-test-password'})).status,400,'reject unknown reset token');
 const expired=issue('verify',Date.now()-1000);
 assert.equal((await post({action:'verify',token:expired})).status,400,'expired token rejected');
 const wrongPurpose=issue('reset');
 assert.equal((await post({action:'verify',token:wrongPurpose})).status,400,'reset token cannot verify email');
 assert.equal(db.prepare('SELECT email_verified FROM sima_login_accounts WHERE id=?').get(id).email_verified,0);
 const token=issue('verify');
 const responses=await Promise.all([post({action:'verify',token}),post({action:'verify',token})]);
 assert.deepEqual(responses.map(response=>response.status).sort(),[200,400],'verification token consumed once under concurrent requests');
 assert.equal(db.prepare('SELECT email_verified FROM sima_login_accounts WHERE id=?').get(id).email_verified,1);
 assert.equal((await post({action:'verify',token})).status,400,'used token rejected');
 console.log('PASS: account recovery origin protection, expired/unknown/purpose-limited tokens, verification persistence and concurrent single use.');
}finally{
 db.prepare('DELETE FROM sima_account_tokens WHERE account_id=?').run(id);
 db.prepare('DELETE FROM sima_login_accounts WHERE id=?').run(id);
 db.close();
}
