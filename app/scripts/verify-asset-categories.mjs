import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
const root='http://127.0.0.1:5178',id='test-assets-'+crypto.randomUUID(),other='test-assets-other-'+crypto.randomUUID(),grant=crypto.randomUUID(),file=crypto.randomUUID(),at=new Date().toISOString();
const find=d=>readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?find(join(d,f.name)):[join(d,f.name)]);
const db=new DatabaseSync(find('.wrangler/state/v3/d1').find(f=>f.endsWith('.sqlite')&&!f.endsWith('metadata.sqlite')));db.exec('PRAGMA busy_timeout=10000');
const cookie=(await fetch(root+'/signin-with-chatgpt?return_to=/',{redirect:'manual'})).headers.getSetCookie().map(s=>s.split(';')[0]).join('; '),headers={cookie,origin:root,'Content-Type':'application/json'};
const url=root+'/api/vault?workspace='+id;
const patch=body=>fetch(url,{method:'PATCH',headers,body:JSON.stringify(body)});
try{
 const w=emptyWorkspace();w.brand.business='Disposable asset fixture';w.compliance=[{id:'tax',title:'Tax record',category:'Tax',fileId:file,reviewDate:'',notes:''}];
 db.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').run(id,JSON.stringify(w),at);
 db.prepare('INSERT INTO sima_workspace_access(id,workspace_id,email,role,created_at) VALUES(?,?,?,?,?)').run(grant,id,'seedy@sites.test','editor',at);
 db.prepare('INSERT INTO sima_private_files(id,workspace_id,name,mime,size,category,created_at) VALUES(?,?,?,?,?,?,?)').run(file,id,'Fixture.pdf','application/pdf',10,'Documents',at);
 assert.equal((await patch({id:file,category:'Logos'})).status,200);
 assert.equal(db.prepare('SELECT category FROM sima_private_files WHERE id=?').get(file).category,'Logos');
 assert.equal(db.prepare('SELECT count(*) n FROM sima_file_policies WHERE file_id=?').get(file).n,0,'Categorisation never grants sharing');
 assert.equal((await patch({id:file,category:'Other',shared:true})).status,400,'Mixed sharing/category payload rejected');
 assert.equal((await patch({id:file,category:'Unknown'})).status,400);
 db.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run('viewer',grant);assert.equal((await patch({id:file,category:'Marketing'})).status,403);
 db.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run('owner',grant);assert.equal((await patch({id:file,shared:true})).status,400,'Recategorised compliance file remains restricted');
 db.prepare('UPDATE sima_private_files SET workspace_id=? WHERE id=?').run(other,file);assert.equal((await patch({id:file,category:'Photos'})).status,400,'Cross-business move denied');
 const img='data:image/png;base64,iVBORw0KGgo=';
 const parsed=workspaceSchema.parse({...emptyWorkspace(),brand:{...w.brand,logo:img},publicProfile:{logo:img,cover:img},assets:[{id:'legacy',name:'Legacy',image:img},{id:'new',name:'Campaign',image:img,category:'Marketing'}]});
 assert.equal(parsed.assets[0].category,undefined);assert.equal(parsed.assets[1].category,'Marketing');assert.equal(parsed.publicProfile.cover,img);
 console.log('Asset checks passed: category persistence, editor/viewer isolation, private sharing preserved, restricted-file protection and legacy image compatibility.');
}finally{db.prepare('DELETE FROM sima_private_files WHERE id=?').run(file);db.prepare('DELETE FROM sima_file_policies WHERE file_id=?').run(file);db.prepare('DELETE FROM sima_workspace_access WHERE id=?').run(grant);db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(id);db.close();}
