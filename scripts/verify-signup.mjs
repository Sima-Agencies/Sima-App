import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';
import {signupSchema} from '../lib/signup.ts';
import {emptyWorkspace} from '../lib/workspace.ts';
import {isSameOrigin,readBoundedJson} from '../lib/request-security.ts';

const sql=new DatabaseSync(':memory:');
sql.exec('CREATE TABLE sima_hub_users(id TEXT,email TEXT);CREATE TABLE sima_workspaces(user_id TEXT PRIMARY KEY,data TEXT,revision INTEGER,updated_at TEXT);');
sql.exec(readFileSync('drizzle/0011_business_accounts.sql','utf8'));
const env={SIMA_MASTER_EMAIL:'admin@example.com',SIMA_ADMIN_EMAIL:'staff@example.com'};
const accountRepository={
 async emailRegistered(email){return !!sql.prepare('SELECT id FROM sima_hub_users WHERE lower(email)=? UNION SELECT id FROM sima_login_accounts WHERE lower(email)=? LIMIT 1').get(email,email)},
 async createWithWorkspace({id,email,name,passwordHash,workspaceJson,at}){sql.exec('BEGIN');try{sql.prepare('INSERT INTO sima_login_accounts(id,email,name,password_hash,email_verified,created_at) VALUES(?,?,?,?,0,?)').run(id,email,name,passwordHash,at);sql.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').run(id,workspaceJson,at);sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}
};
const createSession=async(_email,_name,id,match)=>{assert.equal(match,false);assert.match(id,/^password:/);return '__Host-sima_login=test; Secure; HttpOnly'};
const compile=(path,prefix)=>{const source=readFileSync(path,'utf8').replace(/^import .*;\r?\n/gm,'');return ts.transpileModule(prefix+'\n'+source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText};
globalThis.__signupServiceTest={env,accountRepository,passwordRecord:async()=> 'salt:verifier',createSession,emptyWorkspace};
const service=await import('data:text/javascript;base64,'+Buffer.from(compile('lib/auth/auth-service.ts','const {env,accountRepository,passwordRecord,createSession,emptyWorkspace}=globalThis.__signupServiceTest;')).toString('base64'));
let allowed=true;
globalThis.__signupRouteTest={signupSchema,isSameOrigin,readBoundedJson,throttle:async()=>allowed,registerAccount:service.registerAccount};
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(compile('app/api/login/signup/route.ts','const {signupSchema,isSameOrigin,readBoundedJson,throttle,registerAccount}=globalThis.__signupRouteTest;')).toString('base64'));
const valid={name:'Test Owner',business:'Test business',email:'test@example.com',password:'Synthetic-password-123',confirmPassword:'Synthetic-password-123'};
const request=(body,origin='https://app.simaagencies.co.za')=>new Request('https://app.simaagencies.co.za/api/login/signup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
assert.equal((await POST(request(valid,'https://other.example'))).status,403);
assert.equal((await POST(request({...valid,confirmPassword:'mismatch'}))).status,400);
assert.equal((await POST(request({...valid,password:'short',confirmPassword:'short'}))).status,400);
assert.equal((await POST(request({...valid,email:'admin@example.com'}))).status,409);
sql.prepare('INSERT INTO sima_hub_users VALUES(?,?)').run('existing-private-business','legacy@example.com');
assert.equal((await POST(request({...valid,email:'legacy@example.com'}))).status,409);
const created=await POST(request(valid));
assert.equal(created.status,201);
assert.equal((await created.json()).url,'/business');
assert.match(created.headers.get('set-cookie'),/HttpOnly/);
const account=sql.prepare('SELECT * FROM sima_login_accounts').get();
assert.equal(account.email_verified,0);
assert.equal(account.password_hash,'salt:verifier');
assert(!JSON.stringify(account).includes(valid.password));
const business=JSON.parse(sql.prepare('SELECT data FROM sima_workspaces WHERE user_id=?').get(account.id).data);
assert.equal(business.brand.business,'Test business');
assert.equal(business.brand.email,valid.email);
assert.equal(business.contacts.length,0);
assert.equal((await POST(request(valid))).status,409);
assert.equal(sql.prepare('SELECT count(*) AS n FROM sima_workspaces').get().n,1,'Duplicate sign-up must not create an extra workspace');
allowed=false;
assert.equal((await POST(request({...valid,email:'another@example.com'}))).status,429);
sql.close();delete globalThis.__signupServiceTest;delete globalThis.__signupRouteTest;
console.log('PASS: sign-up validates input, rejects reserved/existing identities, creates one private workspace, limits attempts and stores no plaintext password.');
