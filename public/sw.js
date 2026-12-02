// Service worker du dashboard Solavi Group.
// - Les pages restent servies par le réseau : rien de privé (plaquettes, équipe) n'est
//   gardé dans le cache de l'appareil.
// - Les ressources statiques (code, polices, logos, icônes) sont mises en cache pour
//   un démarrage rapide de l'application installée.
// - Sans réseau, une page « Hors connexion » s'affiche à la place d'une erreur du navigateur.

const VERSION = "v1";
const STATIC_CACHE = `solavi-static-${VERSION}`;
const OFFLINE_URL = "/hors-ligne";
const PRECACHE = [OFFLINE_URL, "/marque/solavi-monogram-green.svg", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/marque/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/icones/") ||
    /\.(woff2|svg|png|jpg|jpeg|webp)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages : réseau d'abord, page « Hors connexion » si le réseau manque.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Ressources statiques : cache d'abord, puis réseau (et mise en cache).
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
