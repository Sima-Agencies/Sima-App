import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.scope, '/');
assert.equal(manifest.start_url, '/?source=installed');
for (const icon of manifest.icons) {
  const png = readFileSync('public' + icon.src);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
}
assert(existsSync('public/icons/apple-touch-icon.png'));
assert(!manifest.start_url.includes('demo'));

// Exercise the worker: only public shell assets may be cached, never a
// successful authenticated navigation, file download, API request or write.
const handlers = new Map();
const cached = [];
let networkFails = false;
let deleted = [];
const offline = new Response('Offline screen');
const context = {
  self: {addEventListener: (name, handler) => handlers.set(name, handler), skipWaiting: async () => {}, clients: {claim: async () => {}}, location: {origin: 'https://app.simaagencies.co.za'}},
  caches: {open: async () => ({addAll: async urls => cached.push(...urls), match: async path => path === '/offline.html' ? offline : undefined}), keys: async () => ['sima-phone-shell-old', 'unrelated-cache', 'sima-phone-shell-v1'], delete: async key => {deleted.push(key);}},
  fetch: async () => {if (networkFails) throw new Error('Offline'); return new Response('Private business page');},
  URL, Response,
};
vm.runInNewContext(readFileSync('public/sw.js', 'utf8'), context);
let pending;
handlers.get('install')({waitUntil: task => {pending = task;}}); await pending;
assert(cached.includes('/offline.html'));
assert(cached.every(path => path === '/offline.html' || path.startsWith('/icons/')));
handlers.get('activate')({waitUntil: task => {pending = task;}}); await pending;
assert.deepEqual(deleted, ['sima-phone-shell-old']);
const dispatch = (path, mode = 'navigate', method = 'GET', origin = 'https://app.simaagencies.co.za') => {
  let response;
  handlers.get('fetch')({request: {url: origin + path, mode, method}, respondWith: task => {response = task;}});
  return response;
};
assert.equal(await (await dispatch('/business')).text(), 'Private business page');
assert.equal(cached.length, 4);
assert.equal(dispatch('/api/workspace', 'cors'), undefined);
assert.equal(dispatch('/api/vault/private-document', 'cors'), undefined);
assert.equal(dispatch('/api/workspace', 'cors', 'POST'), undefined);
assert.equal(dispatch('/business', 'navigate', 'GET', 'https://another.example'), undefined);
networkFails = true;
assert.equal(await (await dispatch('/business')).text(), 'Offline screen');
assert.equal(cached.length, 4);
console.log('Phone app checks passed: manifest, icon sizes, real workspace launch, offline fallback and private-data cache isolation.');
