import assert from 'node:assert/strict';
import {publicProfileSchema,demoPublicProfile} from '../lib/profile-schema.ts';
import {makeZip} from '../lib/zip.ts';
const demo=demoPublicProfile();assert.equal(demo.demo,true);
const parsed=publicProfileSchema.parse({...demo,privateDocuments:['tax.pdf'],bankAccount:'secret',customerContacts:['customer']});
assert.equal(parsed.privateDocuments,undefined);assert.equal(parsed.bankAccount,undefined);assert.equal(parsed.customerContacts,undefined);
assert.equal(publicProfileSchema.safeParse({...demo,website:'javascript:alert(1)'}).success,false);
assert.equal(publicProfileSchema.safeParse({...demo,social:{...demo.social,facebook:'file:///private'}}).success,false);
const zip=makeZip([{name:'hello.txt',data:new TextEncoder().encode('hello')}]);const view=new DataView(zip.buffer);
assert.equal(view.getUint32(0,true),0x04034b50);assert.equal(view.getUint32(14,true),0x3610a686,'Known CRC-32 for hello');assert.equal(view.getUint32(zip.length-22,true),0x06054b50);assert.equal(view.getUint16(zip.length-12,true),1);
assert.equal(new TextDecoder().decode(zip.slice(39,44)),'hello');
console.log('PASS: public-profile whitelist, unsafe URL rejection, demo labels and ZIP contents / checksum.');

const {publicWebsiteUrl,publicDnsAddress,websiteSuggestions}=await import('../lib/website-profile.ts');
const {googleLinkHint,googleListingUrl}=await import('../lib/google-business.ts');
assert.equal(publicWebsiteUrl('business.co.za/about?campaign=sample').href,'https://business.co.za/about');
assert.throws(()=>publicWebsiteUrl('https://127.0.0.1'));
assert.throws(()=>publicWebsiteUrl('https://business.internal'));
assert.throws(()=>publicWebsiteUrl('https://user@business.co.za/'));
assert.equal(publicDnsAddress('192.168.0.1'),false);
assert.equal(publicDnsAddress('fd12::2'),false);
assert.equal(publicDnsAddress('2606:4700::1'),true);
assert.equal(publicDnsAddress('93.184.215.14'),true);
assert.deepEqual(websiteSuggestions({description:'Sample company description'},'Website title','We make doors',[
 JSON.stringify({'@graph':[{'@type':'LocalBusiness',name:'Example Doors',address:{addressLocality:'Sandton',addressRegion:'Gauteng'}}]}),
]),{name:'Example Doors',tagline:'We make doors',bio:'Sample company description',location:'Sandton, Gauteng'});
const siteOffer=websiteSuggestions({},'Studio','', [JSON.stringify({'@type':'LocalBusiness',name:'Studio',offers:[{'@type':'Offer',price:'R 2500',priceCurrency:'ZAR',itemOffered:{'@type':'Service',name:'Logo design',description:'Brand identity'}}]})]);
assert.equal(siteOffer.catalogue?.[0]?.price,2500);
assert.equal(siteOffer.catalogue?.[0]?.name,'Logo design');
assert.equal(googleLinkHint(googleListingUrl('https://www.google.com/maps/search/?query=Bakery&query_place_id=ChIJabcdefghij')).placeId,'ChIJabcdefghij');
assert.equal(googleLinkHint(googleListingUrl('https://www.google.com/maps/place/Sima+Digital+Agencies/')).query,'Sima Digital Agencies');
assert.throws(()=>googleListingUrl('https://www.google.com.invalid/maps/place/SIMA'));
