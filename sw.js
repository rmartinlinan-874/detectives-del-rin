// Guarda la web en el móvil para que funcione sin cobertura.
const V = "gym-v10";
const APP = ["./", "index.html", "styles.css", "app.js", "sync.js", "data.js", "avatars.js", "caso.js", "firebase.js",
  "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "vendor/leaflet.js", "vendor/leaflet.css", "vendor/anton-latin-400-normal.woff2", "vendor/archivo-latin-400-normal.woff2",
  "vendor/archivo-latin-700-normal.woff2", "vendor/permanent-marker-latin-400-normal.woff2"];
const TILES = "gym-tiles";

self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(APP.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname.endsWith("tile.openstreetmap.org")) {
    // Mapa: lo ya visto queda guardado para verlo sin cobertura
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch { return hit || Response.error(); }
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  // App: siempre la versión guardada completa. Para publicar cambios hay que subir el número de V.
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request).catch(async () => (await c.match("index.html")) || Response.error())));
});
