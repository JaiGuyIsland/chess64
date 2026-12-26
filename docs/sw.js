// chess64 service worker: makes the site installable and playable offline.
// Strategy: network-first (so updates show up), falling back to the cache; the big, immutable
// Stockfish files are cache-first.
const CACHE = "chess64-v2";
const BASE = new URL("./", self.location).href;

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll([BASE, BASE + "stockfish/stockfish-19-lite-single.js", BASE + "stockfish/stockfish-19-lite-single.wasm"]);
      // Also cache every JS/CSS chunk so lazily-loaded pages work offline. Failure here must not break installation.
      try {
        const list = await (await fetch(BASE + "precache.json", { cache: "no-store" })).json();
        await Promise.all(list.map((f) => c.add(BASE + f).catch(() => {})));
      } catch {
        /* optional */
      }
    })(),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(BASE)) return;
  const isEngine = req.url.includes("/stockfish/");
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (isEngine) {
        const hit = await cache.match(req);
        if (hit) return hit;
      }
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        const hit = (await cache.match(req)) || (req.mode === "navigate" ? await cache.match(BASE) : undefined);
        if (hit) return hit;
        throw new Error("offline and not cached");
      }
    })(),
  );
});
