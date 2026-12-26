// Données : lecture en direct, écriture, espaces « moi » (privé) et « duo » (partagé), mode exemple.
// Base Supabase, avec une copie sur l'appareil : tout s'affiche et s'enregistre d'abord ici, puis part vers le serveur.
window.LP = window.LP || {};
(function () {
  const { iso, addMonths, monthKey, id: newId } = LP;
  const empty = () => ({ items: {}, log: {}, tx: {}, prefs: {} });
  const S = LP.S = {
    phase: 'load',      // load → config | anonyme | secours | ok | panne
    slow: false, readOnly: false, noPerso: false, horsLigne: false, muette: false,
    compte: null, duo: null, invite: null, secours: null,
    demo: false, uid: null, space: 'moi', route: 'tableau',
    dlg: null, toast: null, menu: false,
    base: { moi: empty(), duo: empty() }, members: {}, v: 0,
  };
  const PREFS0 = { theme: 'orbite', deco: '', nick: '', sleep: 8, sport: 150, books: 12, mix: true, onboarded: false, rem: { duo: true, bilan: '' },
    kpis: [{ id: 'sommeil7', st: 'barres' }, { id: 'habitudes', st: 'anneau' }, { id: 'routines', st: 'jauge' }, { id: 'taches', st: 'segments' }, { id: 'sport', st: 'barres' }, { id: 'reste', st: 'chiffre' }, { id: 'score', st: 'courbe' }, { id: 'objectifs', st: 'jauge' }],
    kpisDuo: [{ id: 'routines', st: 'anneau' }, { id: 'taches', st: 'segments' }, { id: 'reste', st: 'chiffre' }, { id: 'objectifs', st: 'jauge' }] };

  // --- Rafraîchissement : un seul rendu par image, même si dix données changent d'un coup.
  let raf = 0, draw = () => {};
  const bump = () => { S.v++; memo.clear(); if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  const memo = new Map();
  const cached = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };

  // --- Fusion identique à celle du serveur : objets fusionnés, listes et valeurs remplacées.
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };

  // --- Changements pas encore confirmés par le serveur, réappliqués par-dessus la copie pour un affichage immédiat.
  // z espace, p propriétaire, c rayon, i fiche, o action (set, patch, del), d contenu.
  let file = [];
  const enVol = new WeakSet(); // partis, réponse attendue
  const appliquer = (o, x) => { if (x.o === 'del') delete o[x.i]; else o[x.i] = { ...(x.o === 'set' ? x.d : merge(o[x.i] || {}, x.d)), id: x.i }; };
  const chezNous = (x) => x.p === (x.z === 'moi' ? S.uid : S.duo);
  const live = () => (S.demo ? LP.demoData() : S.base);
  const view = (space, col) => cached(`view|${space}|${col}`, () => {
    const out = { ...live()[space][col] };
    if (!S.demo) for (const x of file) if (x.z === space && x.c === col && chezNous(x)) appliquer(out, x);
    return out;
  });
  const list = (space, kind) => cached(`list|${space}|${kind}`, () => Object.values(view(space, kind === 'tx' ? 'tx' : 'items')).filter((x) => kind === 'tx' || x.k === kind));
  const find = (space, id, col = 'items') => view(space, col)[id];
  const logs = (space) => view(space, 'log');
  const prefs = () => cached('prefs', () => { const { id: _, ...x } = (S.demo ? S.demoPrefs : view('moi', 'prefs').prefs) || {}, p = merge(PREFS0, x); return { ...p, theme: LP.lireTheme(p) }; });
  const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? null : v)));

  // --- Copie sur l'appareil (IndexedDB). Si le navigateur la refuse, tout marche quand même, mais seulement en ligne.
  const coffre = {
    ouvert: null,
    db() { return (this.ouvert ||= new Promise((ok, non) => { const r = indexedDB.open('life-planner', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); })); },
    async faire(mode, f) { try { const t = (await this.db()).transaction('kv', mode), r = f(t.objectStore('kv')); return await new Promise((ok, non) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => non(t.error); }); } catch (e) { return undefined; } },
    lire(k) { return this.faire('readonly', (o) => o.get(k)); }, poser(k, v) { return this.faire('readwrite', (o) => o.put(v, k)); }, oublier(k) { return this.faire('readwrite', (o) => o.delete(k)); },
  };
  let seul = false; // deux onglets ouverts : seul le premier tient la file d'attente sur l'appareil
  const retenirFile = () => (seul ? coffre.poser('file:' + S.uid, file) : null);
  let rt = 0; const retenirCopie = () => { clearTimeout(rt); rt = setTimeout(() => { if (S.uid) coffre.poser('copie:' + S.uid, { base: S.base, t: S.t, duo: S.duo, members: S.members, invite: S.invite }); }, 400); };

  function write(space, col, id, op, data) {
    data = data && clean(data);
    if (S.demo) {
      if (col === 'prefs') S.demoPrefs = merge(S.demoPrefs || {}, data);
      else { const c = LP.demoData()[space][col]; if (op === 'del') delete c[id]; else c[id] = op === 'set' ? { id, ...data } : merge(c[id] || { id }, data); }
      return bump();
    }
    if (!S.uid || !S.duo) return toast('Pas de connexion aux données : rien n’a été enregistré.');
    const p = space === 'moi' ? S.uid : S.duo, q = file[file.length - 1];
    // Frappe au fil de l'eau : on complète le changement qui attend plutôt que d'en empiler cinquante.
    if (op === 'patch' && q && !enVol.has(q) && q.o !== 'del' && q.z === space && q.p === p && q.c === col && q.i === id) q.d = merge(q.d, data);
    else file.push({ z: space, p, c: col, i: id, o: op, d: data });
    bump(); retenirFile(); bientot(250);
  }
  const colOf = (kind) => (kind === 'tx' ? 'tx' : 'items');
  const add = (space, kind, data, id = newId()) => { write(space, colOf(kind), id, 'set', { k: kind, at: iso(), by: S.uid, ...data }); return id; };
  const patch = (space, kind, id, data) => write(space, colOf(kind), id, 'patch', data);
  // « putDoc » : crée ou complète une fiche à identifiant fixe (année, budget, menu de la semaine).
  const putDoc = (space, kind, id, data) => write(space, 'items', id, 'patch', { k: kind, ...data });
  const patchLog = (space, key, data) => write(space, 'log', key, 'patch', { d: key.includes('W') ? weekStart(key) : key.length === 7 ? key + '-01' : key, ...data });
  const weekStart = (k) => { const [y, w] = k.split('-W').map(Number); return LP.addDays(LP.monday(`${y}-01-04`), (w - 1) * 7); };
  const setPrefs = (data) => { if (data.theme) { LP.applyTheme(data.theme); data = { ...data, ...LP.rangerTheme(data.theme) }; } return write('moi', 'prefs', 'prefs', 'patch', data); };
  function remove(space, kind, id) {
    const col = colOf(kind), old = find(space, id, col); if (!old) return;
    write(space, col, id, 'del');
    toast('Supprimé.', { label: 'Annuler', fn: () => { const { id: _, ...d } = old; write(space, col, id, 'set', d); } });
  }

  let tt; function toast(text, act) { clearTimeout(tt); S.toast = { text, act }; bump(); tt = setTimeout(() => { S.toast = null; bump(); }, act ? 7000 : 4500); }

  // --- Démarrage : l'identification d'abord (compte.js), puis les données.
  let lent = 0;
  const patience = () => { clearTimeout(lent); lent = setTimeout(() => { S.slow = true; bump(); }, 10000); };
  function start(onDraw) { draw = onDraw; bump(); patience(); return LP.compte.demarrer(); }

  // Ouvre les données d'un compte : la copie de l'appareil tout de suite, puis ce qui a changé sur le serveur.
  const verrous = new Set();
  async function ouvrir(uid) {
    S.uid = null; S.phase = 'load'; S.slow = false; patience(); bump(); if (enCours) await enCours;
    // On repart de zéro : rien de la personne connectée juste avant ne doit rester à l'écran ni en mémoire.
    clearTimeout(rt); clearTimeout(minuteur); file = []; echecs = 0; S.base = { moi: empty(), duo: empty() }; Object.assign(S, { t: null, duo: null, members: {}, invite: null, horsLigne: false, muette: false, space: 'moi', dlg: null, wz: null, rap: null, rapVu: false }); S.uid = uid;
    seul = verrous.has(uid) || !navigator.locks || await new Promise((ok) => { navigator.locks.request('lp-' + uid, { ifAvailable: true }, (v) => { ok(!!v); return v ? new Promise(() => {}) : null; }).catch(() => ok(true)); }); if (seul) verrous.add(uid);
    const [c, f] = await Promise.all([coffre.lire('copie:' + uid), seul ? coffre.lire('file:' + uid) : null]);
    if (Array.isArray(f)) file = f.concat(file);
    if (c?.t && c.duo) { S.base = { moi: { ...empty(), ...c.base.moi }, duo: { ...empty(), ...c.base.duo } }; S.t = c.t; S.duo = c.duo; S.members = c.members; S.invite = c.invite; pret(); }
    return cycle();
  }
  function pret() { if (S.phase !== 'load') return; clearTimeout(lent); S.slow = false; S.phase = 'ok'; memo.clear(); LP.applyTheme(prefs().theme); bump(); }

  // --- Échanges avec le serveur, un seul à la fois : on envoie ce qui attend, puis on lit ce qui a changé.
  // Fenêtre visible : toutes les 5 secondes à deux (ou invitation en attente), 15 secondes seul. Les changements de l'autre personne arrivent tout seuls.
  let enCours = null, encore = false, minuteur = 0, echecs = 0;
  const bientot = (ms) => { if (enCours) { encore = true; return; } clearTimeout(minuteur); minuteur = setTimeout(cycle, ms); };
  function cycle() { if (enCours) { encore = true; return enCours; } clearTimeout(minuteur); return (enCours = tour().finally(() => { enCours = null; if (S.uid && !S.sortie) bientot(encore ? 50 : document.hidden ? 120000 : echecs ? Math.min(5000 * echecs, 30000) : Object.keys(S.members).length > 1 || S.invite ? 5000 : 15000); encore = false; })); }
  async function tour() {
    if (!S.uid) return;
    try {
      await envoyer(); await recevoir(); echecs = 0;
      if (S.phase === 'ok' && !S.rapVu) { S.rapVu = true; LP.rappels.ouverture().catch(() => { S.rapVu = false; }); } // une fois par ouverture
      if (prefs().onboarded && prefs().theme !== document.documentElement.dataset.lp) LP.applyTheme(prefs().theme); // thème changé sur un autre appareil
      if (S.horsLigne) { S.horsLigne = S.muette = false; bump(); }
      const nick = prefs().nick; if (prefs().onboarded && nick && S.members[S.uid]?.nick !== nick) { await LP.rpc('prenom', { n: nick }); S.members[S.uid] = { nick }; bump(); }
    } catch (e) {
      if (!e?.reseau) console.error(e);
      echecs++; if (S.phase === 'load') S.slow = true;
      if (!S.horsLigne || S.muette !== (navigator.onLine && echecs > 3)) { S.horsLigne = true; S.muette = navigator.onLine && echecs > 3; } bump();
    }
  }
  const REFUS = 'Un changement a été refusé : contenu trop long.';
  async function envoyer() {
    while (file.length) {
      const lot = []; let poids = 0; for (const x of file) { poids += JSON.stringify(x).length; if (lot.length && (lot.length >= 150 || poids > 6e5)) break; lot.push(x); enVol.add(x); }
      let bons = lot;
      try { await LP.rpc('ecrire', { ops: lot }); } catch (e) {
        if (!e?.refus) throw e;
        // Un contenu refusé ne doit pas bloquer les suivants : on les passe un par un.
        bons = []; for (const x of lot) try { await LP.rpc('ecrire', { ops: [x] }); bons.push(x); } catch (z) { if (!z?.refus) throw z; toast(REFUS); }
      }
      for (const x of bons) if (chezNous(x)) appliquer(S.base[x.z][x.c], x);
      file = file.filter((x) => !lot.includes(x)); bump(); retenirFile(); retenirCopie();
    }
  }
  const pareil = (a, b) => a === b || (isObj(a) && isObj(b) ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => pareil(a[k], b[k])) : Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => pareil(x, b[i])) : false);
  async function recevoir() {
    const r = await LP.rpc('synchro', { depuis: S.t || null, duo_vu: S.duo });
    if (!r) return LP.compte.fermeParServeur();
    const avant = S.duo, nb = Object.keys(S.members).length; let neuf = S.phase === 'load';
    if (r.duo !== avant) { S.base.duo = empty(); neuf = true; }
    for (const f of r.fiches) { const o = S.base[f.z][f.c], x = { ...f.d, id: f.i }; if (f.x ? f.i in o : !pareil(o[f.i], x)) { neuf = true; if (f.x) delete o[f.i]; else o[f.i] = x; } }
    if (!pareil(S.members, r.membres) || !pareil(S.invite, r.invitation)) neuf = true;
    Object.assign(S, { t: r.t, duo: r.duo, members: r.membres, invite: r.invitation });
    if (avant && r.duo === avant && nb === 1 && Object.keys(r.membres).length === 2) toast('Invitation acceptée : vous êtes deux !');
    if (avant && avant !== S.uid && r.duo === S.uid && !S.jePars) toast('Ton duo a été fermé. Ton espace privé n’a pas bougé.');
    S.jePars = false; pret(); if (neuf) { bump(); retenirCopie(); }
  }
  addEventListener('online', () => cycle()); addEventListener('focus', () => S.uid && cycle()); document.addEventListener('visibilitychange', () => { if (!document.hidden && S.uid) cycle(); });
  // Avant de partir : tout ce qui attend doit être arrivé. Faux s'il reste des changements sur l'appareil.
  async function toutEnvoyer() { for (let i = 0; i < 40 && file.length; i++) { await cycle(); if (S.horsLigne) break; } return !file.length; }
  async function oublierAppareil() { const u = S.uid; clearTimeout(rt); file = []; S.uid = null; await coffre.oublier('file:' + u); await coffre.oublier('copie:' + u); }

  // --- Reprise d'une sauvegarde : complète ce qui existe, ne supprime rien.
  async function importer(txt) {
    let d; try { d = JSON.parse(txt); } catch (e) { return 'Ce fichier n’est pas une sauvegarde du life planner.'; }
    if (!isObj(d?.moi?.items) || !isObj(d?.a_deux)) return 'Ce fichier n’est pas une sauvegarde du life planner.';
    // Les fiches portent l'identifiant de l'ancien compte : on le remplace par celui-ci.
    const par = {}; Object.values(d.moi.items).forEach((x) => { if (x?.by) par[x.by] = (par[x.by] || 0) + 1; });
    const vieux = d.moi_id || Object.keys(par).sort((a, b) => par[b] - par[a])[0];
    if (vieux && /^[\w-]{3,}$/.test(vieux) && vieux !== S.uid) d = JSON.parse(JSON.stringify(d).split(`"${vieux}"`).join(`"${S.uid}"`));
    const ok = (id) => /^[A-Za-z0-9_-]{1,60}$/.test(id), poser = (z, c, i, x) => { const { id: _, ...o } = x; file.push({ z, p: z === 'moi' ? S.uid : S.duo, c, i, o: 'patch', d: clean(o) }); };
    for (const [z, src] of [['moi', d.moi], ['duo', d.a_deux]]) for (const [c, o] of [['items', src.items], ['tx', src.operations], ['log', src.suivi]]) for (const i in o || {}) if (ok(i) && isObj(o[i])) poser(z, c, i, o[i]);
    if (isObj(d.reglages)) poser('moi', 'prefs', 'prefs', { ...d.reglages, onboarded: true });
    bump(); await retenirFile(); await toutEnvoyer(); return '';
  }

  // --- Personnes du foyer : prénom choisi dans l'application, sinon nom du compte.
  const me = () => (S.demo ? 'demo-moi' : S.uid || 'invite');
  const people = () => (S.demo ? { 'demo-moi': { nick: prefs().nick || 'Toi' }, 'demo-duo': { nick: 'Camille' } } : S.members);
  const nameOf = (uid) => (!uid ? 'Les deux' : people()[uid]?.nick || (uid === me() ? prefs().nick || 'Moi' : 'Ma moitié'));

  Object.assign(LP, { bump, cached, list, find, logs, prefs, add, patch, putDoc, patchLog, setPrefs, remove, toast, start, ouvrir, cycle, toutEnvoyer, oublierAppareil, importer, me, people, nameOf, weekStart, write, view });
})();
