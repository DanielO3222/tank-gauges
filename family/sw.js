/* Family tree service worker, scope /family/. App shell network-first; photos cache-first. */
const VERSION = "ft-v2.7";
const SHELL = ["./","index.html","style.css","app.js","data.js","manifest.webmanifest",
  "icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon-32.png",
  "photos/gordon.jpg","photos/amy.jpg","photos/dorothy.jpg","photos/inez.jpg","photos/orb.jpg",
  "photos/school-1923.jpg"];
const SHELL_FILES = new Set(["","index.html","app.js","style.css","data.js","manifest.webmanifest"]);

function isSw(url) { return url.pathname.endsWith("/sw.js"); }
function isShell(req, url) {
  if (req.mode === "navigate") return true;
  return SHELL_FILES.has(url.pathname.split("/").pop());
}
function fromNet(req) {
  return fetch(req, {cache: "no-store"}).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  });
}
function fromCache(req, nav) {
  return caches.match(req, {ignoreSearch: true}).then(h => h ||
    (nav ? caches.match("index.html", {ignoreSearch: true}) : undefined) ||
    Response.error());
}
function networkFirst(req, nav) {
  const net = fromNet(req);
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000));
  return Promise.race([net, timeout]).catch(() => fromCache(req, nav).catch(() => net));
}
function cacheFirst(req) {
  return caches.match(req, {ignoreSearch: true}).then(hit => hit ||
    fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; }));
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter(k => k.startsWith("ft-") && k !== VERSION);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    /* Only force-reload when replacing an older worker. A first-time install
       must not navigate: that plus skipWaiting can loop the tab. */
    if (!old.length) return;
    const windows = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    await Promise.all(windows.map(c => c.navigate ? c.navigate(c.url) : Promise.resolve()));
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* Never intercept sw.js: the browser must revalidate it itself (GH Pages max-age is 600s). */
  if (isSw(url)) return;
  if (isShell(req, url)) {
    e.respondWith(networkFirst(req, req.mode === "navigate"));
    return;
  }
  e.respondWith(cacheFirst(req));
});
