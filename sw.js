// Tramo: guarda la app y los trozos de mapa vistos para poder abrirla sin cobertura
const APP = 'tramo-app-v5', TILES = 'tramo-tiles-v1', MAX_TILES = 3000;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png',
  './leaflet.css', './leaflet.js', './leaflet-rotate.js', './capacitor.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trimTiles() {
  const c = await caches.open(TILES), ks = await c.keys();
  for (let i = 0; i < ks.length - MAX_TILES; i++) await c.delete(ks[i]);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Ruta, búsqueda y carreteras: siempre de internet
  if (/router\.project-osrm|nominatim|overpass|open-meteo/.test(url.hostname)) return;
  // Mapa: primero lo guardado
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname.endsWith('basemaps.cartocdn.com')) {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) { c.put(req, res.clone()); if (Math.random() < 0.05) trimTiles(); }
      return res;
    }));
    return;
  }
  // La página: primero internet (para recibir mejoras), si no hay, la guardada
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { caches.open(APP).then(c => c.put('./index.html', res.clone())); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Resto (Leaflet, fuentes, iconos): guardado, y si no, internet
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(APP).then(c => c.put(req, cp)); }
    return res;
  })));
});
