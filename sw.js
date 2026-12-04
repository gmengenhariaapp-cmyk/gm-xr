// GM XR - service worker: guarda o app e as bibliotecas 3D para abrir mais rápido e sem internet
const CACHE = 'gmxr-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;
  // bibliotecas versionadas no CDN: cache primeiro
  if (CDN.test(url)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    })));
    return;
  }
  // arquivos do próprio app: rede primeiro (pega atualizações), cache se estiver offline
  if (url.startsWith(self.location.origin)) {
    if (/\.(ifc|glb|gltf|fbx|obj)(\?|$)/i.test(url)) return; // modelos grandes não vão para o cache
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    }).catch(() => caches.match(req).then(h => h || caches.match('./index.html'))));
  }
});
