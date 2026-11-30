import assert from 'node:assert/strict';
import {emptyWorkspace,workspaceSchema} from '../lib/workspace.ts';
import {generateBrandStarter} from '../lib/brand-starter.ts';

const empty=emptyWorkspace();
assert.throws(()=>generateBrandStarter(empty),/business name/);
const source={...empty,brand:{...empty.brand,business:'Example Workshop',about:'Practical repairs and maintenance.',email:'hello@example.test',primary:'#70558e'}};
const generated=workspaceSchema.parse(generateBrandStarter(source,'2026-11-29T12:00:00Z'));
assert.equal(generated.creations.length,5);
assert.equal(generated.invoiceTemplate.colour,'#70558e');
assert.ok(generated.creations.every(item=>item.brand.business==='Example Workshop'));
assert.equal(source.creations.length,0,'Source workspace stays unchanged');
assert.equal(generateBrandStarter(generated,'2026-11-30T12:00:00Z').creations.length,5,'Refresh does not duplicate drafts');
console.log('Brand starter drafts and invoice default passed.');
