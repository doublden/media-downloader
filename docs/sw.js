// Only cache the shell. Never intercept clipboard links or cache downloaded files here.
const prefix = 'cloudload-shell-' + self.registration.scope;
const version = prefix + '-0.2.0-dev.3-originals1';
const shell = ['./', './index.html', './style.css', './app.js', './cobalt.js', './media.js', './strings.js',
  './storage.js', './export.js', './batch.js', './links.js', './sources.js', './extra-media.js', './manifest.webmanifest', './icons/apple.png', './icons/192.png', './icons/512.png'];
const assets = new Set(shell.map(path => new URL(path, self.location.href).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !assets.has(req.url) || req.cache === 'no-store') return;
  event.respondWith(fetch(req).catch(async () => (await caches.open(version)).match(req)));
});
