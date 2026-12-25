/* sw.js – service worker: lets the app open offline and makes it installable.
   Strategy: ask the network first (so updates arrive), fall back to the saved copy offline.
   Change CACHE to "arcane-v2" etc. if you ever want to force a full refresh. */
const CACHE = "arcane-v1";
const FILES = ["./", "Achieve.html", "Achieve.css", "Achieve.js", "StepCounter.js", "NativeSteps.js",
               "Auth.js", "PWA.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {}))))   // one missing file won't break install
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match("Achieve.html")))
  );
});
