// Keeps the guide working with weak or no signal.
const CACHE = "osaka-v13";
const CORE = ["./", "./index.html", "./Sortable.min.js", "./manifest.json", "./icon-192.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.includes("firestore.googleapis.com")) return; // Firestore keeps its own offline copy
  // Pages: try the network first so updates show up, fall back to the saved copy.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req.url, {cache: "no-store"}).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put("./index.html", c)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // Fonts, Firebase code and our own files: serve the saved copy, refresh in the background.
  const sameOrStatic = url.origin === location.origin || /gstatic\.com|fonts\.googleapis\.com/.test(url.hostname);
  if (sameOrStatic) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
