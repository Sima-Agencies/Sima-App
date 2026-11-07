import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {emptyWorkspace} from '../lib/workspace.ts';
import {businessInsight,reviewSchema} from '../lib/admin-insights.ts';
const root='http://127.0.0.1:5178';
const find=d=>readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?find(join(d,f.name)):[join(d,f.name)]);
const db=new DatabaseSync(find('.wrangler/state/v3/d1').find(f=>f.endsWith('.sqlite')&&!f.endsWith('metadata.sqlite')));db.exec('PRAGMA busy_timeout=10000');
const id='test-admin-'+crypto.randomUUID(),file=crypto.randomUUID(),grant=crypto.randomUUID(),at=new Date().toISOString();
const cookie=(await fetch(root+'/signin-with-chatgpt?return_to=/',{redirect:'manual'})).headers.getSetCookie().map(s=>s.split(';')[0]).join('; '),headers={cookie,origin:root,'Content-Type':'application/json'};
const w=emptyWorkspace();w.brand.business='Disposable admin fixture';w.contacts=[{id:'customer',name:'PRIVATE CUSTOMER',company:'',email:'PRIVATE-CUSTOMER@example.test',phone:''}];w.invoiceTemplate={bank:'PRIVATE BANK DETAILS'};w.compliance=[{id:'bank',title:'PRIVATE BANK FILE',category:'Banking',fileId:file,reviewDate:'2030-01-01',notes:'PRIVATE TAX PIN'}];
try{
 db.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').run(id,JSON.stringify(w),at);
 db.prepare('INSERT INTO sima_workspace_access(id,workspace_id,email,role,created_at) VALUES(?,?,?,?,?)').run(grant,id,'seedy@sites.test','owner',at);
 db.prepare('INSERT INTO sima_private_files(id,workspace_id,name,mime,size,category,created_at) VALUES(?,?,?,?,?,?,?)').run(file,id,'PRIVATE BANK FILE.pdf','application/pdf',10,'Documents',at);
 assert.equal((await fetch(root+'/api/admin/business?workspace='+id)).status,403);
 assert.equal((await fetch(root+'/api/admin/domain',{method:'POST',headers:{...headers,origin:'https://evil.test'},body:'{}'})).status,403);
 let r=await fetch(root+'/api/admin/business?workspace='+id,{headers:{cookie}});assert.equal(r.status,200,await r.clone().text());let detail=await r.json();assert.equal(detail.files.length,0);assert.equal(detail.privateFileCount,1);assert.ok(!JSON.stringify(detail).includes('PRIVATE'));
 r=await fetch(root+'/api/vault?workspace='+id,{method:'PATCH',headers,body:JSON.stringify({id:file,shared:true})});assert.equal(r.status,400,'Compliance file cannot be shared');
 db.prepare('INSERT INTO sima_file_policies(file_id,visibility,set_by,updated_at) VALUES(?,?,?,?)').run(file,'sima','fixture',at);
 assert.equal((await fetch(root+'/api/admin/files?workspace='+id+'&file='+file,{headers:{cookie}})).status,403,'Restricted file blocked even with stale share policy');
 w.compliance=[];db.prepare('UPDATE sima_workspaces SET data=? WHERE user_id=?').run(JSON.stringify(w),id);
 r=await fetch(root+'/api/admin/business?workspace='+id,{headers:{cookie}});detail=await r.json();assert.equal(detail.files.length,1);
 r=await fetch(root+'/api/vault?workspace='+id,{method:'PATCH',headers,body:JSON.stringify({id:file,shared:false})});assert.equal(r.status,200);assert.equal((await fetch(root+'/api/admin/files?workspace='+id+'&file='+file,{headers:{cookie}})).status,403,'Revoked sharing takes effect');
 const base={workspace:id,reason:'Disposable integration test action'};
 r=await fetch(root+'/api/admin/business',{method:'POST',headers,body:JSON.stringify({...base,action:'review',review:{registrationStatus:'Evidence reviewed'}})});assert.equal(r.status,400,'Evidence requires registration number and source');
 r=await fetch(root+'/api/admin/business',{method:'POST',headers,body:JSON.stringify({...base,action:'review',review:{registrationNumber:'DEMO-ONLY',registrationStatus:'Evidence reviewed',evidenceUrl:'https://www.cipc.co.za/',reviewNote:'Disposable test only',funding:['business-plan']}})});assert.equal(r.status,200,await r.clone().text());
 for(const audience of ['client','sima']){r=await fetch(root+'/api/admin/business',{method:'POST',headers,body:JSON.stringify({...base,action:'record',title:'Fixture '+audience,body:'Disposable service update',audience})});assert.equal(r.status,200);}
 r=await fetch(root+'/api/records?workspace='+id,{headers:{cookie}});const records=await r.json();assert.equal(records.records.length,1);assert.equal(records.records[0].audience,'client');
 r=await fetch(root+'/api/admin/domain',{method:'POST',headers,body:JSON.stringify({domain:'http://127.0.0.1:8080/secret'})});assert.equal(r.status,400,'DNS tool rejects URL/IP targets');
 db.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run('editor',grant);assert.equal((await fetch(root+'/api/vault?workspace='+id,{method:'PATCH',headers,body:JSON.stringify({id:file,shared:true})})).status,403,'Editor cannot grant admin file access');
 const insight=businessInsight(emptyWorkspace(),[],reviewSchema.parse({}),at);assert.equal(insight.complianceScore,0);assert.equal(insight.fundingScore,0);assert.equal(insight.outstanding,0);
 assert.ok(db.prepare('SELECT COUNT(*) AS n FROM sima_hub_audit WHERE target=?').get(id).n>=3);
 console.log('PASS: admin authorisation, redacted business detail, restricted/stale/revoked file policies, owner-only sharing, evidence requirements, client/internal records, DNS input bounds, checklist baselines and audit records.');
}finally{for(const table of ['sima_business_reviews','sima_business_records','sima_workspace_access','sima_private_files'])db.prepare('DELETE FROM '+table+' WHERE workspace_id=?').run(id);db.prepare('DELETE FROM sima_file_policies WHERE file_id=?').run(file);db.prepare('DELETE FROM sima_hub_audit WHERE target=?').run(id);db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(id);db.close();}
