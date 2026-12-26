/* Bilan retraite PNC · fonctionnement hors connexion (réseau d'abord, copie locale en secours) */
const CACHE = "bilanretraite-v6";
const FICHIERS = ["./", "index.html", "css/style.css", "js/regles.js", "js/classeurs.js", "js/lecture.js", "js/frise.js", "js/rapport.js", "js/titres-pdf.js", "js/piste.js", "js/app.js", "js/import-pdf.js", "js/import-af.js", "js/import-image.js", "vendor/jspdf.umd.min.js", "vendor/jspdf.plugin.autotable.min.js", "vendor/pdf.min.js", "vendor/pdf.worker.min.js", "polices/x1.woff2", "polices/x2.woff2", "polices/x-complement-regular.woff2", "polices/x-complement-bold.woff2", "polices/pdf-r.ttf", "polices/pdf-b.ttf", "img/logo-unac-blanc.png", "img/titre-blanc.svg", "img/fond.jpg", "img/calendrier.svg", "img/factures.svg", "icons/favicon.png", "icons/icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("bilanretraite-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
