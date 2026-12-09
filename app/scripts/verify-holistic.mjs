// Loopback-only integration tests with disposable records. Never runs against production.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {emptyWorkspace} from '../lib/workspace.ts';
import {demoPublicProfile} from '../lib/profile-schema.ts';
const hub='http://127.0.0.1:5178',pub='http://127.0.0.1:5180';
function localDB(root){const find=d=>readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?find(join(d,f.name)):[join(d,f.name)]);const file=find(join(root,'.wrangler/state/v3/d1')).find(f=>f.endsWith('.sqlite')&&!f.endsWith('metadata.sqlite'));const db=new DatabaseSync(file);db.exec('PRAGMA busy_timeout=10000');return db;}
import {existsSync} from 'node:fs';
// This suite also needs the separate public-profiles project checked out next to this one.
if(!existsSync(resolve('../sima-business-profiles/.wrangler/state/v3/d1'))){console.log('SKIP: holistic checks need ../sima-business-profiles running locally on port 5180.');process.exit(0);}
const mainDB=localDB('.'),profileDB=localDB(resolve('../sima-business-profiles'));
const id='test-holistic-'+crypto.randomUUID(),grant=crypto.randomUUID(),slug=id,publicId=id;
const auth=async base=>(await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'})).headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
const cookie=await auth(hub),pubCookie=await auth(pub),headers={cookie,origin:hub,'Content-Type':'application/json'},pubHeaders={cookie:pubCookie,origin:pub,'Content-Type':'application/json'},control={Authorization:'Bearer local-profile-test-only','Content-Type':'application/json'};
const data=emptyWorkspace();data.brand.business='Disposable local fixture';data.clientProjects=[{id:'request',title:'Fixture request',brief:'',lead:'',due:'',nextUpdate:'',waiting:'sima',team:[],milestones:[],messages:[],proofs:[],changes:[],charges:[]}];let fileId='',reviewId='';
try{
 assert.equal((await fetch(hub+'/api/admin')).status,403);assert.equal((await fetch(hub+'/api/admin',{headers:{'oai-authenticated-user-email':'seedy@sites.test','oai-authenticated-user-id':'local_seedy'}})).status,403);
 mainDB.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').run(id,JSON.stringify(data),new Date().toISOString());
 mainDB.prepare('INSERT INTO sima_workspace_access(id,workspace_id,email,role,created_at) VALUES(?,?,?,?,?)').run(grant,id,'seedy@sites.test','editor',new Date().toISOString());
 const profile=demoPublicProfile();profile.slug=slug;profile.name='Disposable public fixture';
 assert.equal((await fetch(hub+'/api/profile?workspace='+id,{method:'POST',headers,body:JSON.stringify({action:'publish',revision:1,confirmPublic:true,profile})})).status,403,'Editor cannot publish');
 const form=new FormData();form.set('file',new File(['%PDF-1.7\nDisposable local fixture\n%%EOF'], 'fixture.pdf',{type:'application/pdf'}));form.set('category','Documents');
 const upload=await fetch(hub+'/api/vault?workspace='+id,{method:'POST',headers:{cookie,origin:hub},body:form});assert.equal(upload.status,200,await upload.clone().text());fileId=(await upload.json()).file.id;
 const download=await fetch(hub+'/api/vault/'+fileId+'?workspace='+id,{headers:{cookie}});assert.equal(download.status,200);assert.ok((await download.text()).startsWith('%PDF-'));
 assert.equal((await fetch(hub+'/api/vault/'+fileId+'?workspace=wrong',{headers:{cookie}})).status,403,'Cross-workspace file denied');
 mainDB.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run('sima',grant);
 assert.equal((await fetch(hub+'/api/vault/'+fileId+'?workspace='+id,{headers:{cookie}})).status,403,'Sima cannot read compliance files');
 mainDB.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run('editor',grant);
 const pack=await fetch(hub+'/api/tender-pack?workspace='+id,{method:'POST',headers,body:JSON.stringify({files:[fileId],title:'Fixture pack'})});assert.equal(pack.status,200);const bytes=new Uint8Array(await pack.arrayBuffer());assert.equal(new DataView(bytes.buffer).getUint32(0,true),0x04034b50);assert.ok(new TextDecoder().decode(bytes).includes('Disposable local fixture'));
 assert.equal((await fetch(pub+'/api/control',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
 const published=await fetch(pub+'/api/control',{method:'POST',headers:control,body:JSON.stringify({action:'publish',id:publicId,profile})});assert.equal(published.status,200,await published.clone().text());
 assert.equal((await fetch(pub+'/'+slug)).status,200,'Public page needs no sign-in');
 const review={slug,action:'review',name:'Fixture reviewer',rating:4,body:'Disposable integration feedback',consent:true};
 assert.equal((await fetch(pub+'/api/reviews',{method:'POST',headers:{'Content-Type':'application/json',origin:pub},body:JSON.stringify(review)})).status,401);
 assert.equal((await fetch(pub+'/api/reviews',{method:'POST',headers:pubHeaders,body:JSON.stringify({...review,consent:false})})).status,400);
 assert.equal((await fetch(pub+'/api/reviews',{method:'POST',headers:{...pubHeaders,origin:'https://other.test'},body:JSON.stringify(review)})).status,403);
 assert.equal((await fetch(pub+'/api/reviews',{method:'POST',headers:pubHeaders,body:JSON.stringify(review)})).status,200);
 assert.equal((await fetch(pub+'/api/reviews',{method:'POST',headers:pubHeaders,body:JSON.stringify({...review,rating:2})})).status,200);
 const rows=profileDB.prepare('SELECT * FROM public_reviews WHERE profile_id=?').all(publicId);assert.equal(rows.length,1);assert.equal(rows[0].rating,2);reviewId=rows[0].id;
 const moderate=await fetch(hub+'/api/admin',{method:'POST',headers,body:JSON.stringify({action:'moderate',target:reviewId,reason:'Disposable test of spam moderation',moderation:'Spam'})});assert.equal(moderate.status,200,await moderate.clone().text());assert.equal(profileDB.prepare('SELECT status FROM public_reviews WHERE id=?').get(reviewId).status,'hidden');assert.ok(mainDB.prepare('SELECT COUNT(*) AS n FROM sima_hub_audit WHERE target=?').get(reviewId).n>=1);
 const override=await fetch(hub+'/api/admin',{method:'POST',headers,body:JSON.stringify({action:'project',target:id,projectId:'request',waiting:'client',reason:'Disposable test of project status override'})});assert.equal(override.status,200);assert.ok(mainDB.prepare('SELECT COUNT(*) AS n FROM sima_hub_audit WHERE target=?').get(id).n>=1);
 assert.equal((await fetch(pub+'/api/control',{method:'POST',headers:control,body:JSON.stringify({action:'unpublish',id:publicId})})).status,200);assert.ok((await(await fetch(pub+'/'+slug)).text()).includes('not published'));
 console.log('PASS: private file upload/download, cross-tenant denial, tender ZIP, publishing roles, public profiles, consent/Origin checks, one review per account, moderation and audited overrides.');
}finally{
 profileDB.prepare('DELETE FROM review_reports WHERE review_id IN (SELECT id FROM public_reviews WHERE profile_id=?)').run(publicId);profileDB.prepare('DELETE FROM public_reviews WHERE profile_id=?').run(publicId);profileDB.prepare('DELETE FROM public_profiles WHERE id=?').run(publicId);profileDB.close();
 mainDB.prepare('DELETE FROM sima_private_files WHERE workspace_id=?').run(id);mainDB.prepare('DELETE FROM sima_hub_audit WHERE target IN (?,?)').run(id,reviewId);mainDB.prepare('DELETE FROM sima_workspace_access WHERE workspace_id=?').run(id);mainDB.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(id);mainDB.close();
}
