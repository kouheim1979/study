/* ENGLISH 80 — offline copy of the app pages.
 * Network first, so a new version shows as soon as there is a connection.
 * The saved copy is used only when the network fails or takes over 4 seconds.
 * Learning records live in localStorage and are never touched here. kindle.html is left alone. */
"use strict";
const CACHE = "english80-app-v1";
const PAGES = ["index.html", "book.html", "quick-quiz.js", "icon-180.png"];
const base = new URL("./", self.location).pathname;
// Cache key: one entry per file, whatever the query string
const keyFor = (url) => {
  const u = new URL(url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(base)) return null;
  const name = u.pathname.slice(base.length) || "index.html";
  return PAGES.includes(name) ? base + name : null;
};

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(PAGES.map((p) => fetch(base + p, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(p); return c.put(base + p, r); }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("english80-app-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const key = keyFor(e.request.url);
  if (!key) return;
  const network = fetch(e.request).then(async (res) => {
    if (res.ok) { const copy = res.clone(); const c = await caches.open(CACHE); await c.put(key, copy); }
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.open(CACHE).then((c) => c.match(key));
    if (!saved) return network;
    const slow = new Promise((resolve) => setTimeout(() => resolve(saved), 4000));
    return Promise.race([network.catch(() => saved), slow]);
  })());
});
