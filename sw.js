// Ouverture sans réseau : le réseau d'abord (toujours la dernière version), la copie locale sinon.
const COPIE = 'life-planner-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== COPIE).map((x) => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), police = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !police)) return; // comptes et données : jamais interceptés
  // La page est rangée sous une adresse unique : un lien d'invitation n'est jamais gardé en mémoire.
  const cle = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : e.request;
  const reseau = () => fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(COPIE).then((x) => x.put(cle, c))); } return r; });
  e.respondWith(police ? caches.match(cle).then((r) => r || reseau()) : reseau().catch(async (err) => { const r = await caches.match(cle); if (r) return r; throw err; }));
});
