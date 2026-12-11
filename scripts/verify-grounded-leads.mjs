import assert from 'node:assert/strict';
import {parseGroundedBuyerRequests} from '../lib/grounded-lead-parser.ts';
import {verifyBuyerRequestPage,verifyBuyerRequestSource} from '../lib/grounded-lead-verifier.ts';

const now=new Date('2026-12-10T10:00:00Z');
const rows=[
 'Moyo Cafe | Looking for a graphic design partner for our new menu | 2026-12-08 | Johannesburg',
 'City Council | Graphic design tender for suppliers | 2026-12-09 | Johannesburg',
 'Old Cafe | Needs graphic design for a menu | 2026-09-01 | Johannesburg',
 'No Citation | Needs graphic design now | 2026-12-08 | Johannesburg',
];
const text=rows.join('\n');
const at=i=>rows.slice(0,i).reduce((total,row)=>total+row.length+1,0);
const result={steps:[{type:'model_output',content:[{type:'text',text,annotations:[
 {type:'url_citation',url:'https://example.co.za/request/menu',start_index:at(0),end_index:at(0)+rows[0].length},
 {type:'url_citation',url:'https://example.co.za/tender',start_index:at(1),end_index:at(1)+rows[1].length},
 {type:'url_citation',url:'https://example.co.za/old',start_index:at(2),end_index:at(2)+rows[2].length},
]}]}]};
const matches=parseGroundedBuyerRequests(result,'graphic design',now);
assert.equal(matches.length,1);
assert.equal(matches[0].mapUrl,'https://example.co.za/request/menu');
assert.equal(matches[0].email,'');
assert.equal(matches[0].phone,'');
assert.equal(matches[0].id,parseGroundedBuyerRequests(result,'graphic design',now)[0].id);
assert.equal(matches[0].postedAt,'2026-12-08');
assert.deepEqual(parseGroundedBuyerRequests({steps:[{type:'model_output',content:[{type:'text',text:rows[0]}]}]},'graphic design',now),[]);
const buyerPage='<html><header>Business notices</header><article><time>8 Dec 2026</time><p>Moyo Cafe is looking for a graphic design partner for our new menu. Email hello@moyocafe.co.za with a portfolio.</p></article></html>';
const verified=verifyBuyerRequestPage(buyerPage,matches[0]);
assert.equal(verified?.email,'hello@moyocafe.co.za');
assert.equal(verified?.phone,'');
assert.equal(verifyBuyerRequestPage('<time>8 Dec 2026</time><p>We offer graphic design for menus.</p>',matches[0]),null);
assert.equal(verifyBuyerRequestPage('<p>Looking for graphic design for a new menu.</p>',matches[0]),null);
assert.equal(verifyBuyerRequestPage('<time>8 Dec 2026</time><script>Looking for a graphic design partner for our new menu.</script>',matches[0]),null);
const fromSource=await verifyBuyerRequestSource(matches[0],async()=>new Response(buyerPage,{headers:{'content-type':'text/html'}}),async()=>true);
assert.equal(fromSource?.email,'hello@moyocafe.co.za');
assert.equal(await verifyBuyerRequestSource({...matches[0],mapUrl:'http://127.0.0.1/private'},async()=>{throw Error('Private URL fetched');}),null);
console.log('PASS: Lead search keeps only fresh, cited requests that match the public source page and never invents contact details.');
