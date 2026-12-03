// Netwerk eerst (zonder browsercache), cache als terugval:
// elke opening met internet haalt de nieuwste bestanden op, offline werkt de laatste versie.
const CACHE = "leonida-v3";
const SHELL = ["./", "index.html", "styles.css", "app.js", "content.json", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Afbeeldingen van de bronsite niet in de app-cache bewaren: de browser cachet ze zelf.
  if (new URL(req.url).hostname === "gameta.gg") return;
  const sameOrigin = new URL(req.url).origin === self.location.origin;
  const network = sameOrigin
    ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
    : fetch(req);
  e.respondWith(
    network
      .then((res) => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || caches.match("index.html")))
  );
});
