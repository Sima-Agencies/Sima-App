import assert from 'node:assert/strict';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
import {compactWorkspace,expandStoredWorkspace,serializeWorkspace,WorkspaceTooLargeError,MAX_STORED_WORKSPACE_BYTES,MEDIA_KEY} from '../lib/workspace-storage.ts';

// A ~250 KB logo, roughly what a designer's PNG export weighs once base64-encoded.
const logo='data:image/png;base64,'+Buffer.from(new Uint8Array(187000).map((_,i)=>65+(i*7)%26)).toString('base64');
const workspace=emptyWorkspace();
workspace.brand.business='Storage test';
workspace.brand.logo=logo;
workspace.contacts=[{id:'c1',name:'Customer',company:'',email:'c@example.test',phone:''}];
const invoice=n=>({id:'inv-'+n,jobId:'',customerId:'c1',quoteId:'',number:'INV-'+n,title:'Work',lines:[{description:'Service',quantity:1,rate:100}],notes:'',status:'sent',dueDate:'2099-01-01',paidAt:'',createdAt:'2026-12-01T10:00:00.000Z',brand:{...workspace.brand},customerSnapshot:workspace.contacts[0]});
workspace.invoices=Array.from({length:40},(_,n)=>invoice(n));
const valid=workspaceSchema.parse(workspace);

// Forty invoices with the logo used to need ~10 MB; stored once it fits comfortably.
const text=serializeWorkspace(valid);
assert.ok(text.length<logo.length*2,'logo stored once, not per invoice');
assert.ok(text.length<MAX_STORED_WORKSPACE_BYTES);
assert.equal(JSON.parse(text)[MEDIA_KEY].length,1);

// Reading restores every copy exactly, through the same schema every reader uses.
const restored=workspaceSchema.parse(JSON.parse(text));
assert.deepEqual(restored,valid);
assert.equal(restored.invoices[39].brand.logo,logo);

// Rows written before this change (no media list) read unchanged; single images stay inline.
const legacy=JSON.parse(JSON.stringify(valid));legacy.invoices=[];
assert.deepEqual(expandStoredWorkspace(legacy),legacy);
assert.equal(compactWorkspace(legacy)[MEDIA_KEY],undefined);
assert.equal(compactWorkspace(legacy).brand.logo,logo);

// Text that merely looks like a marker is never touched.
const note=JSON.parse(JSON.stringify(valid));note.invoices[0].notes='media:0 and media-ref:0';
assert.equal(workspaceSchema.parse(JSON.parse(serializeWorkspace(note))).invoices[0].notes,'media:0 and media-ref:0');

// Rows D1 cannot store are refused with a typed error instead of a database failure.
const huge=JSON.parse(JSON.stringify(valid));huge.invoices=[];huge.graphicDesign='x'.repeat(1_000_000);huge.studioDesign='y'.repeat(60000);
huge.assets=Array.from({length:8},(_,i)=>({id:'a'+i,name:'Photo '+i,image:'data:image/png;base64,'+String.fromCharCode(65+i).repeat(119000)}));
assert.throws(()=>serializeWorkspace(huge),WorkspaceTooLargeError);

console.log('PASS: shared images stored once, exact restore, legacy rows unchanged, marker safety and size guard.');
