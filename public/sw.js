/* Installation shell only. Never store business pages, API responses or files. */
const SHELL_CACHE = 'sima-phone-shell-v1';
self.addEventListener('push',event=>event.waitUntil(self.registration.showNotification('SIMA Business Hub',{body:'Your workspace has a new update. Open SIMA to review it.',icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',tag:'sima-workspace-update',data:{url:'/business?view=notifications'}})));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(clients.openWindow('/business?view=notifications'))});
const SHELL_URLS = ['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('sima-phone-shell-') && key !== SHELL_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(SHELL_CACHE);
    return await cache.match('/offline.html') || new Response('SIMA Hub needs an internet connection. Reconnect and reload.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  }));
});
