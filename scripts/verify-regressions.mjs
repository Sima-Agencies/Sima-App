import assert from 'node:assert/strict';
import {emptyWorkspace,total} from '../lib/workspace.ts';
import {appendTasks} from '../lib/task-actions.ts';
const base=process.env.SIMA_TEST_ORIGIN||'http://127.0.0.1:5178';
assert.equal((await fetch(base+'/api/workspace')).status,401,'anonymous API read denied');
assert.equal((await fetch(base+'/api/workspace',{headers:{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'forged@example.test'}})).status,401,'local preview rejects spoofed identity');
for(const endpoint of ['chat','task-assistant'])assert.equal((await fetch(base+'/api/ai/'+endpoint,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:'{}'})).status,401);
const login=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});
const cookie=login.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
assert.ok(cookie);
const headers={cookie,'Content-Type':'application/json',origin:base};
const read=async()=>{const r=await fetch(base+'/api/workspace',{headers});assert.equal(r.status,200);return r.json()};
const existing=await read();
const put=(revision,data,overrides={})=>fetch(base+'/api/workspace',{method:'PUT',headers:{...headers,...overrides},body:JSON.stringify({revision,data})});
try {
  const task={title:'Test task',done:false,stage:'todo',priority:'urgent',start:'2026-10-25',due:'2026-10-30',assignee:''};
  const data=appendTasks(emptyWorkspace(),'', [task,{...task,title:'Second task'},{...task,title:'Third task'}]);
  data.brand.business='Sima local regression test';
  assert.equal(total([{description:'Service',quantity:2,rate:150}]),300);
  for(const origin of ['https://other.test','https://localhost.evil.example','https://127.0.0.1.evil.example'])assert.equal((await put(existing.revision,data,{origin})).status,403);
  assert.equal((await put(existing.revision,data)).status,200);
  let current=await read();assert.equal(current.data.jobs[0].tasks.length,3);assert.equal(current.data.jobs[0].tasks[0].priority,'urgent');
  assert.equal((await put(existing.revision,data)).status,409);
  const concurrent=await Promise.all([put(current.revision,data),put(current.revision,data)]);
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
  current=await read();
  const invalid=structuredClone(data);invalid.brand.primary='javascript:alert(1)';
  assert.equal((await put(current.revision,invalid)).status,400);
  for(const endpoint of ['chat','task-assistant'])assert.equal((await fetch(base+'/api/ai/'+endpoint,{method:'POST',headers:{...headers,origin:'https://other.test'},body:'{}'})).status,403);
  const status=await(await fetch(base+'/api/ai/chat',{headers})).json();
  if(!status.configured){
    const result=await fetch(base+'/api/ai/task-assistant',{method:'POST',headers,body:JSON.stringify({goal:'Prepare a launch',business:'Test'})});
    assert.equal(result.status,503);
    assert.equal((await result.json()).tasks,undefined,'no fake AI fallback');
  }
  console.log('PASS: auth, spoof protection, strict origins, task persistence, concurrent revisions, validation and honest AI status.');
}finally{
  const current=await read();assert.equal((await put(current.revision,existing.data)).status,200);
}
