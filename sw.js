// Ouverture sans réseau : le réseau d'abord (toujours la dernière version), la copie locale sinon.
const COPIE = 'life-planner-5';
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
// Rappels : la notification arrive ici, même application fermée. Toucher la notification ouvre la journée.
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json(); } catch (x) { /* message illisible : on prévient quand même, Apple l'exige */ } e.waitUntil(self.registration.showNotification(d.t || 'Rappel', { body: d.b || 'Touche pour voir ce qu’il y a à faire.', tag: d.k, icon: 'icones/icone-192.png', lang: 'fr' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => (l[0] ? l[0].focus().then((c) => c.postMessage({ aller: 'aujourdhui' })) : clients.openWindow('./#aujourdhui')))); });
