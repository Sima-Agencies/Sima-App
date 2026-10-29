import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomBytes,createHash} from 'node:crypto';
import {emptyWorkspace} from '../lib/workspace.ts';
import {demoPublicProfile} from '../lib/profile-schema.ts';
const require=createRequire(import.meta.url),{sqlite}=require('../server/storage.cjs'),db=sqlite(),base='http://127.0.0.1:5184';
const id='fixture-'+randomBytes(6).toString('hex'),admin=id+'-admin',other=id+'-other',stamp=new Date().toISOString();
const hash=t=>createHash('sha256').update(t).digest('hex'),token=randomBytes(32).toString('hex'),adminToken=randomBytes(32).toString('hex'),otherToken=randomBytes(32).toString('hex');
const headers=t=>({cookie:'__Host-sima_session='+t,origin:base,'Content-Type':'application/json'});
const post=(path,body,t=token,method='POST')=>fetch(base+path,{method,headers:headers(t),body:JSON.stringify(body)});
let file='',slug=id,profileId='';
try{
 for(const [uid,email,t] of [[id,id+'@example.test',token],[admin,'sima-admin@example.test',adminToken],[other,other+'@example.test',otherToken]]){db.prepare('INSERT INTO sima_auth_users(id,email,name,created_at) VALUES(?,?,?,?)').run(uid,email,'Test owner',stamp);db.prepare('INSERT INTO sima_auth_sessions VALUES(?,?,?)').run(hash(t),uid,Date.now()+600000);}
 const signInToken=randomBytes(32).toString('hex');
 db.prepare('INSERT INTO sima_auth_challenges(token_hash,email,name,expires_at) VALUES(?,?,?,?)').run(hash(signInToken),id+'@example.test','Test owner',Date.now()+600000);
 const confirmation=await fetch(base+'/api/auth/verify?token='+signInToken);
 assert.equal(confirmation.status,200);
 assert.ok(db.prepare('SELECT token_hash FROM sima_auth_challenges WHERE token_hash=?').get(hash(signInToken)),'Email scanner GET must not consume sign-in');
 const form=new URLSearchParams({token:signInToken,return_to:'https://untrusted.example/'});
 const blockedSignIn=await fetch(base+'/api/auth/verify',{method:'POST',headers:{origin:'https://untrusted.example'},body:form,redirect:'manual'});
 assert.equal(blockedSignIn.status,403);
 const signedIn=await fetch(base+'/api/auth/verify',{method:'POST',headers:{origin:base},body:form,redirect:'manual'});
 assert.equal(signedIn.status,303);assert.equal(signedIn.headers.get('location'),base+'/');
 const issuedCookie=signedIn.headers.get('set-cookie');
 for(const flag of ['__Host-sima_session=','HttpOnly','Secure','SameSite=lax','Path=/'])assert.ok(issuedCookie.toLowerCase().includes(flag.toLowerCase()),flag);
 assert.equal((await fetch(base+'/api/workspace',{headers:{cookie:issuedCookie.split(';')[0]}})).status,200);
 const replay=await fetch(base+'/api/auth/verify',{method:'POST',headers:{origin:base},body:form,redirect:'manual'});
 assert.equal(replay.headers.get('location'),base+'/login?error=expired','Sign-in link must work only once');
 assert.equal((await fetch(base+'/api/workspace')).status,401);
 assert.equal((await fetch(base+'/api/admin')).status,403);
 assert.equal((await fetch(base+'/api/admin',{headers:{'oai-authenticated-user-id':admin,'oai-authenticated-user-email':'sima-admin@example.test'}})).status,403,'Gateway headers cannot grant access');
 assert.equal((await fetch(base+'/login')).status,200);assert.equal((await fetch(base+'/demo')).status,200);
 const w=emptyWorkspace();w.brand.business='Standalone test business';
 let r=await post('/api/workspace',{revision:0,data:w},token,'PUT');assert.equal(r.status,200,await r.clone().text());
 r=await fetch(base+'/api/workspace',{headers:headers(token)});assert.equal(r.status,200);assert.equal((await r.json()).data.brand.business,w.brand.business);
 assert.equal((await fetch(base+'/api/workspace?workspace='+id,{headers:headers(otherToken)})).status,403);
 assert.equal((await fetch(base+'/api/admin',{headers:headers(token)})).status,403);
 assert.equal((await fetch(base+'/api/admin',{headers:headers(adminToken)})).status,200);
 const f=new FormData();f.set('category','Documents');f.set('file',new Blob(['%PDF-1.4\nStandalone fixture\n%%EOF'],{type:'application/pdf'}),'fixture.pdf');
 r=await fetch(base+'/api/vault',{method:'POST',headers:{cookie:headers(token).cookie,origin:base},body:f});assert.equal(r.status,200,await r.clone().text());file=(await r.json()).file.id;
 assert.equal((await fetch(base+'/api/vault/'+file,{headers:headers(token)})).status,200);assert.equal((await fetch(base+'/api/vault/'+file,{headers:headers(otherToken)})).status,404);
 r=await post('/api/vault',{id:file,category:'Other'},token,'PATCH');assert.equal(r.status,200);
 const p={...demoPublicProfile(),slug,name:w.brand.business,demo:false};r=await post('/api/profile',{action:'publish',revision:1,profile:p,confirmPublic:true});assert.equal(r.status,200,await r.clone().text());
 r=await fetch(base+'/p/'+slug);assert.equal(r.status,200);assert.ok((await r.text()).includes(w.brand.business));profileId=db.prepare('SELECT id FROM public_profiles WHERE slug=?').get(slug).id;
 r=await post('/api/reviews',{slug,action:'review',name:'Test customer',rating:4,body:'Disposable review fixture',consent:true},otherToken);assert.equal(r.status,200,await r.clone().text());
 assert.equal(db.prepare('SELECT count(*) n FROM public_reviews WHERE profile_id=?').get(profileId).n,1);
 r=await post('/api/auth/logout',{});assert.equal(r.status,200);assert.equal((await fetch(base+'/api/workspace',{headers:headers(token)})).status,401,'Session revoked');
 console.log('PASS: standalone login page, anonymous demo, unforgeable identity, private workspace, admin permissions, file isolation, categories, public profile, customer feedback and sign-out.');
}finally{
 if(file){try{require('node:fs').unlinkSync(require('node:path').join(require('../server/storage.cjs').root,'files',file));}catch{}db.prepare('DELETE FROM sima_file_policies WHERE file_id=?').run(file);db.prepare('DELETE FROM sima_private_files WHERE id=?').run(file);}
 for(const table of ['public_reviews','public_profiles'])db.prepare('DELETE FROM '+table+' WHERE '+(table==='public_profiles'?'slug':'profile_id')+'=?').run(table==='public_profiles'?slug:profileId);
 for(const uid of [id,admin,other]){db.prepare('DELETE FROM review_quota WHERE user_id=?').run(uid);db.prepare('DELETE FROM sima_auth_sessions WHERE user_id=?').run(uid);db.prepare('DELETE FROM sima_auth_users WHERE id=?').run(uid);db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(uid);db.prepare('DELETE FROM sima_hub_users WHERE id=?').run(uid);}db.close();
}
