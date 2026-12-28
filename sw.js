// Bump VERSION for every change to cached assets.
const VERSION = 'v1.10';
const BASE = self.registration.scope;
const PREFIX = 'star-reading-pwa-' + BASE + '-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './', './index.html', './privacy.html',
  './css/style.css', './css/extras.css', './css/celestial.css', './css/onboarding.css', './js/analytics.js', './js/extras.js', './js/challenge.js', './js/learning.js', './js/app.js', './js/daily-tip.js', './js/onboarding.js', './js/core.js', './js/chart.js',
  './vendor/astronomy-engine.js', './vendor/LICENSE-astronomy-engine.txt',
  './data/glossary.json', './data/readings-core.json',
  './data/readings-profile.json', './data/todays-line.json',
  ...Array.from({length: 12}, (_, i) => './data/unit' + (i + 1) + '.json'),
  './manifest.webmanifest', './pwa.js', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const URLS = FILES.map(path => new URL(path, BASE).href);
const KNOWN = new Set(URLS);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(URLS.map(url => new Request(url, {cache: 'reload'})));
  })());
  // Do not interrupt an active lesson with skipWaiting().
});
// Activate only after an explicit request from the foreground app.
// A worker update is scope-wide: do not interrupt another open app window.
self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'SR_ACTIVATE_UPDATE') return;
  const port = event.ports && event.ports[0];
  const reply = data => { if (port) port.postMessage(data); };
  event.waitUntil((async () => {
    try {
      const source = event.source;
      if (!source || !source.id || !source.url || !source.url.startsWith(BASE)) {
        reply({ok:false, reason:'invalid-client'}); return;
      }
      const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      if (windows.some(c => c.id !== source.id && c.url.startsWith(BASE))) {
        reply({ok:false, reason:'other-window'}); return;
      }
      reply({ok:true, version:VERSION});
      await self.skipWaiting();
    } catch (error) {
      reply({ok:false, reason:'activation-failed'});
    }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || !url.href.startsWith(BASE)) return;
  if (req.mode === 'navigate') { url.search = ''; url.hash = ''; }
  if (!KNOWN.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(req);
  })());
});
