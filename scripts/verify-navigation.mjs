import assert from 'node:assert/strict';
import {mobileNavigation,primaryNavigation,workspaceAreas,workspaceViews,isWorkspaceView,areaFor,viewLabel} from '../lib/workspace-navigation.ts';
// A preservation check against the pre-restructure view contract, rather than only the new menu.
const existing=['crm','performance','notifications','automations','finance','brand','operations','growth','desk','search','connections','home','tasks','advisory','connect','create','assets','projects','profile','website','compliance'];
assert.deepEqual(workspaceAreas.map(a=>a.label),['Home','Manage','Build','Compliance','Tenders','My Business']);
for(const view of existing){assert.ok(isWorkspaceView(view),`Lost legacy destination: ${view}`);assert.ok(viewLabel(view),`Missing label: ${view}`);}
for(const area of workspaceAreas)for(const link of [{view:area.view},...area.items])assert.ok(workspaceViews.includes(link.view),`Invalid target ${link.view}`);
assert.deepEqual(primaryNavigation.map(item=>item.label),['Home','Finance','Sales','Work','Tenders','Create']);
assert.deepEqual(mobileNavigation.map(item=>item.label),['Home','Finance','Create','Sales','Profile']);
assert.equal(isWorkspaceView('__proto__'),false);assert.equal(isWorkspaceView('https://example.com'),false);
assert.equal(areaFor('operations'),'manage');assert.equal(areaFor('profile'),'business');
assert.equal(areaFor('growth'),'grow');assert.equal(areaFor('connections'),'business');
assert.equal(areaFor('create','Invoices'),'manage');assert.equal(areaFor('assets'),'build');
assert.equal(areaFor('compliance'),'compliance');
console.log('PASS: six areas retain every legacy view; finance documents, identity, files and integrations have unambiguous homes.');

const {normalizeWorkspaceDestination}=await import('../lib/workspace-navigation.ts');
assert.deepEqual(normalizeWorkspaceDestination('finance','Point of sale'),{view:'crm',tab:'Point of sale'});
assert.deepEqual(normalizeWorkspaceDestination('growth','Tender Notifier'),{view:'growth',tab:'Tenders'});
assert.deepEqual(normalizeWorkspaceDestination('create','Invoices'),{view:'finance',tab:'Invoices'});
assert.deepEqual(normalizeWorkspaceDestination('create','Quotations'),{view:'finance',tab:'Quotations'});
assert.deepEqual(normalizeWorkspaceDestination('create','Receipts'),{view:'finance',tab:'Invoices'});
