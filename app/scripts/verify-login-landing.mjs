import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

// Exercise the real sign-in handlers with isolated identities and no external account writes.
function loadModule(file, dependencies, globals={}) {
  const source=readFileSync(file,'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const exports={};
  runInNewContext(outputText,{exports,Date,crypto,Response,Headers,URL,URLSearchParams,AbortSignal,...globals,require(name){
    assert.ok(Object.hasOwn(dependencies,name),'Unexpected dependency: '+name);
    return dependencies[name];
  }},{filename:file});
  return exports;
}

const destination=loadModule('lib/login-destination.ts',{});
assert.equal(destination.BUSINESS_HOME,'/business');
const env={SIMA_MASTER_EMAIL:'admin@example.test',GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-secret'};
const accounts={findLoginByEmail:async()=>({id:'owner',name:'Owner',password_hash:'test'}),emailRegistered:async()=>false,createWithWorkspace:async()=>{}};
const native={
  createSession:async()=>'session=test; HttpOnly',
  passwordRecord:async()=>'test',verifyMaster:async()=>true,verifyPassword:async()=>true,
  cookie:()=>'state=; Max-Age=0',cookieValue:()=>['state','verifier',Date.now()].join('.'),oauthCookie:'state'
};
const service=loadModule('lib/auth/auth-service.ts',{
  'cloudflare:workers':{env},'./account-repository':{accountRepository:accounts},
  '../native-login':native,'../workspace':{emptyWorkspace:()=>({brand:{}})},'../login-destination':destination
});
for(const email of [env.SIMA_MASTER_EMAIL,'owner@example.test']){
  assert.equal((await service.loginWithPassword(email,'fixture')).url,'/business');
}
const registration=await service.registerAccount({name:'New Owner',business:'Fixture',email:'new@example.test',password:'fixture'});
assert.equal(registration.session.url,'/business');

for(const email of [env.SIMA_MASTER_EMAIL,'owner@example.test']){
  const {GET}=loadModule('app/api/login/google/callback/route.ts',{
    'cloudflare:workers':{env},'../../../../../lib/native-login':native,'../../../../../lib/login-destination':destination
  },{fetch:async url=>Response.json(url.includes('/token')?{access_token:'fixture'}:{email,email_verified:true,hd:'example.test',sub:'example-subject'})});
  const response=await GET(new Request('https://example.test/api/login/google/callback?state=state&code=fixture'));
  assert.equal(response.status,302);
  assert.equal(response.headers.get('Location'),'/business');
  assert.match(response.headers.get('Set-Cookie'),/session=test/);
}

const invoicePath='/invoice/'+'a'.repeat(72);
assert.equal(destination.salesReturnPath(invoicePath),invoicePath);
for(const unsafe of ['https://example.test','//example.test','/admin','/invoice/123','/invoice/'+'a'.repeat(72)+'?extra=1']){
  assert.equal(destination.salesReturnPath(unsafe),'/business');
}
assert.match(readFileSync('components/sign-in.tsx','utf8'),/window\.location\.replace\(returnTo\?salesReturnPath\(returnTo\):BUSINESS_HOME\)/);
assert.doesNotMatch(readFileSync('app/page.tsx','utf8'),/['"]\/admin['"]/);
console.log('PASS: new accounts, password users, master administrator and successful Google callbacks land on Business Hub Home.');
