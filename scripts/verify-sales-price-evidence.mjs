import assert from 'node:assert/strict';
import {productSchema} from '../lib/commerce.ts';
import {collectPriceEvidence,groundSalesDraftItems} from '../lib/sales-price-evidence.ts';
import {emptyWorkspace} from '../lib/workspace.ts';

const data=emptyWorkspace();
data.products=[productSchema.parse({id:'design',name:'Logo design',unit:'project',price:1200,active:true,createdAt:'2026-12-09T08:00:00Z'}),productSchema.parse({id:'private',name:'Client-specific support',price:99,customerIds:['client-a'],createdAt:'2026-12-09T08:00:00Z'})];
const evidence=collectPriceEvidence(data);
assert.equal(evidence.length,1);
const suggestions=groundSalesDraftItems('Logo design | Two concepts and a final pack | 2\nWebsite design | Build a responsive website | 1',evidence).split('\n');
assert.match(suggestions[0],/1200\.00 \| inherit \| 2400\.00 \| Products & Services catalogue · 2026-12-09/);
assert.match(suggestions[1],/Website design \| Build a responsive website \| 1 \| each \|  \| inherit \|  \| Price needed/);
assert.ok(!suggestions.join('\n').includes('99.00'));
console.log('PASS: AI line items use saved prices and leave unknown prices blank.');
