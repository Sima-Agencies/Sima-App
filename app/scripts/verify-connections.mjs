import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {emptyWorkspace} from '../lib/workspace.ts';
import {approvedHandover,connectionAction} from '../lib/business-connections.ts';
import {lulekaDemo} from '../lib/luleka-demo.ts';
const root='http://127.0.0.1:5178',id='test-connect-'+crypto.randomUUID(),grant=crypto.randomUUID(),at=new Date().toISOString();
const find=d=>readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?find(join(d,f.name)):[join(d,f.name)]);
const db=new DatabaseSync(find('.wrangler/state/v3/d1').find(f=>f.endsWith('.sqlite')&&!f.endsWith('metadata.sqlite')));db.exec('PRAGMA busy_timeout=10000');
const cookie=(await fetch(root+'/signin-with-chatgpt?return_to=/',{redirect:'manual'})).headers.getSetCookie().map(s=>s.split(';')[0]).join('; '),headers={cookie,origin:root,'Content-Type':'application/json'};
const url=root+'/api/connections?workspace='+id;
async function act(body,h=headers){return fetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});}
try{
 const w=emptyWorkspace();w.brand.business='Disposable connection fixture';
 db.prepare('INSERT INTO sima_workspaces(user_id,data,revision,updated_at) VALUES(?,?,1,?)').run(id,JSON.stringify(w),at);
 db.prepare('INSERT INTO sima_workspace_access(id,workspace_id,email,role,created_at) VALUES(?,?,?,?,?)').run(grant,id,'seedy@sites.test','owner',at);
 assert.equal((await fetch(url)).status,401);
 assert.equal((await act({action:'request',provider:'yoco',confirmed:true},{...headers,origin:'https://evil.test'})).status,403);
 assert.equal((await act({action:'identity',legalName:'Fixture',registrationNumber:'invalid',confirmed:true})).status,400);
 assert.equal((await act({action:'request',provider:'yoco',confirmed:false})).status,400);
 assert.equal((await act({action:'identity',legalName:'PRIVATE LEGAL FIXTURE',registrationNumber:'2026/123456/07',confirmed:true})).status,200);
 assert.equal((await act({action:'request',provider:'yoco',confirmed:true,token:'DO NOT STORE',status:'connected'})).status,200);
 let result=await (await fetch(url,{headers:{cookie}})).json();assert.equal(result.liveConnections,0);assert.equal(result.records.find(r=>r.provider==='identity').data.verified,false);assert.equal(result.records.find(r=>r.provider==='yoco').status,'requested');assert.ok(!JSON.stringify(result).includes('DO NOT STORE'));assert.ok(!JSON.stringify(result).includes('actorId'));
 const queue=await (await fetch(root+'/api/admin/connections',{headers:{cookie}})).json();assert.ok(queue.records.some(r=>r.workspaceId===id));assert.ok(!JSON.stringify(queue).includes('PRIVATE LEGAL FIXTURE'));assert.ok(!JSON.stringify(queue).includes('2026/123456/07'));
 assert.equal((await act({action:'withdraw',provider:'yoco'})).status,200);
 result=await (await fetch(url,{headers:{cookie}})).json();assert.equal(result.records.find(r=>r.provider==='yoco').status,'withdrawn');
 for(const role of ['editor','viewer','sima']){db.prepare('UPDATE sima_workspace_access SET role=? WHERE id=?').run(role,grant);assert.equal((await act({action:'request',provider:'bank',confirmed:true})).status,403,role+' cannot request');}
 db.prepare('DELETE FROM sima_workspace_access WHERE id=?').run(grant);assert.equal((await fetch(url,{headers:{cookie}})).status,403,'No cross-business access');
 assert.equal(connectionAction.safeParse({action:'connect',provider:'bank',confirmed:true}).success,false);
 const demo=lulekaDemo();const proofs=demo.clientProjects.flatMap(p=>p.proofs);if(proofs.length){proofs[0].status='approved';proofs[0].reviewer='Test owner';proofs[0].reviewedAt=at;const handover=approvedHandover(demo);assert.ok(handover.some(p=>p.reviewer==='Test owner'));assert.equal(new Set(handover.map(p=>p.id)).size,handover.length);assert.ok(handover.every(p=>p.status==='approved'));}
 assert.equal(db.prepare('SELECT count(*) n FROM sima_hub_audit WHERE target=?').get(id).n,3);
 console.log('Connection checks passed: owner access, explicit request confirmation, withdrawal, private identity, no fake connected status, audit and approved-version handover.');
}finally{
 for(const table of ['sima_business_connections','sima_hub_audit'])db.prepare('DELETE FROM '+table+' WHERE '+(table==='sima_hub_audit'?'target':'workspace_id')+'=?').run(id);
 db.prepare('DELETE FROM sima_workspace_access WHERE id=?').run(grant);db.prepare('DELETE FROM sima_workspaces WHERE user_id=?').run(id);db.close();
}
