// Calculs : score du jour, régularité, séries, sommeil, budget, objectifs et catalogue des KPI.
window.LP = window.LP || {};
(function () {
  const { iso, addDays, diffDays, dow, weekKey, monthKey, addMonths, daysInMonth, monday, nightHours, hm, clamp, num, eur, fH, pct, plural, cached, list, logs, prefs, S } = LP;

  const AREAS = [
    { id: 'sante', name: 'Santé', icon: 'heart' }, { id: 'travail', name: 'Travail', icon: 'briefcase' }, { id: 'argent', name: 'Argent', icon: 'wallet' }, { id: 'couple', name: 'Couple', icon: 'users' },
    { id: 'proches', name: 'Proches', icon: 'smile' }, { id: 'maison', name: 'Maison', icon: 'house' }, { id: 'loisirs', name: 'Loisirs', icon: 'compass' }, { id: 'esprit', name: 'Esprit', icon: 'brain' }];
  const area = (id) => AREAS.find((a) => a.id === id);

  // Quels espaces compter : « moi » inclut le partagé si l'option est active.
  const spacesOf = (scope) => (scope === 'duo' ? ['duo'] : prefs().mix && !S.noPerso ? ['moi', 'duo'] : ['moi']);
  // Un élément partagé me concerne s'il est à moi ou aux deux.
  const mine = (x, sp, scope) => sp === 'moi' || scope === 'duo' || !x.who || x.who === LP.me();
  const gather = (kind, scope) => cached(`g|${kind}|${scope}`, () => spacesOf(scope).flatMap((sp) => list(sp, kind).filter((x) => mine(x, sp, scope)).map((x) => ({ ...x, _s: sp }))));

  // --- Routines. Clé de suivi selon le rythme : jour, semaine ou mois.
  const rKey = (r, d) => (r.freq === 'semaine' ? weekKey(d) : r.freq === 'mois' ? monthKey(d) : d);
  const rDue = (r, d) => !r.off && (r.at || d) <= d && (r.freq !== 'jour' || !r.days?.length || r.days.includes(dow(d)));
  const rState = (r, d) => { const c = logs(r._s || 'moi')[rKey(r, d)]?.r?.[r.id] || {}; const steps = r.steps || []; return { checks: c, done: steps.filter((s) => c[s.id]).length, total: steps.length }; };
  // --- Habitudes : fraction atteinte (0 à 1).
  const hDue = (h, d) => !h.off && (h.at || d) <= d && (!h.days?.length || h.days.includes(dow(d)));
  const hVal = (h, d) => logs('moi')[d]?.h?.[h.id] || 0;
  const hFrac = (h, d) => (h.mode === 'qty' ? clamp(hVal(h, d) / (h.target || 1)) : hVal(h, d) ? 1 : 0);
  // --- Défis : actifs entre leur début et leur fin.
  const cEnd = (c) => addDays(c.start, (c.days || 30) - 1);
  const cActive = (c, d) => c.start <= d && d <= cEnd(c);
  const cDone = (c, d, uid = LP.me()) => !!logs(c._s || 'moi')[d]?.c?.[c.id]?.[uid];

  // Score d'une journée : cases cochées sur cases prévues (routines, habitudes, défis, tâches).
  const dayParts = (d, scope = 'moi') => cached(`day|${scope}|${d}`, () => {
    const r = [0, 0], h = [0, 0], c = [0, 0], t = [0, 0];
    for (const x of gather('routine', scope)) if (x.freq === 'jour' && rDue(x, d)) { const s = rState(x, d); r[0] += s.done; r[1] += s.total; }
    if (scope === 'moi') for (const x of list('moi', 'habit')) if (hDue(x, d)) { h[0] += hFrac(x, d); h[1]++; }
    const who = scope === 'duo' ? Object.keys(LP.people()) : [LP.me()];
    for (const x of gather('challenge', scope)) if (cActive(x, d)) for (const u of who) { c[1]++; if (cDone(x, d, u)) c[0]++; }
    for (const x of gather('task', scope)) { if (x.due === d) { t[1]++; if (x.done) t[0]++; } else if (x.done && x.doneAt === d) { t[0]++; t[1]++; } }
    const done = r[0] + h[0] + c[0] + t[0], total = r[1] + h[1] + c[1] + t[1];
    return { r, h: [h[0] + c[0], h[1] + c[1]], t, done, total, score: total ? done / total : null };
  });
  const lastDays = (n, end = iso()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
  // La journée en cours n'entre dans l'historique qu'une fois complète, ou si c'est la toute première.
  const scoreSeries = (n, scope) => { const s = lastDays(n + 1).map((d) => ({ d, v: dayParts(d, scope).score })), t = s[n]; return t.v === 1 || !s.slice(0, n).some((x) => x.v != null) ? s.slice(1) : s.slice(0, n); };
  const avg = (a) => { const b = a.filter((x) => x != null); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };

  // Régularité sur n jours. La journée en cours ne compte que si elle est déjà faite : pas de pénalité le matin.
  function adherence(due, frac, n) {
    let got = 0, plan = 0; const today = iso();
    for (const d of lastDays(n)) if (due(d)) { const f = frac(d); if (d === today && f < 1) continue; got += f; plan++; }
    return { got, plan, p: plan ? got / plan : null };
  }
  function streak(due, ok) { let n = 0, d = iso(); if (due(d) && !ok(d)) d = addDays(d, -1); for (let i = 0; i < 730; i++, d = addDays(d, -1)) { if (!due(d)) { if (i > 60 && !n) break; continue; } if (!ok(d)) break; n++; } return n; }
  const habitStreak = (h) => streak((d) => hDue(h, d), (d) => hFrac(h, d) >= 1);
  const rAdh = (r, n) => {
    if (r.freq === 'jour') return adherence((d) => rDue(r, d), (d) => { const s = rState(r, d); return s.total ? s.done / s.total : 0; }, n);
    // Hebdo et mensuel : une période compte une fois ; la période en cours seulement si elle est finie.
    const seen = new Set(); let got = 0, plan = 0; const cur = rKey(r, iso());
    for (const d of lastDays(n)) { const k = rKey(r, d); if (seen.has(k) || !rDue(r, d)) continue; seen.add(k); const s = rState(r, d), f = s.total ? s.done / s.total : 0; if (k === cur && f < 1) continue; got += f; plan++; }
    return { got, plan, p: plan ? got / plan : null };
  };

  // Le grand contrôle : tout ce que j'ai décidé, comparé à ce que je fais vraiment.
  const commitments = (n, scope) => cached(`com|${n}|${scope}`, () => {
    const out = [];
    for (const r of gather('routine', scope)) if (!r.off) out.push({ name: r.title, type: 'Routine', to: 'routines', _s: r._s, ...rAdh(r, n) });
    if (scope === 'moi') {
      for (const h of list('moi', 'habit')) if (!h.off) out.push({ name: h.title, type: 'Habitude', to: 'habitudes', ...adherence((d) => hDue(h, d), (d) => hFrac(h, d), n) });
      const sl = nights(n); if (sl.length) { const g = sl.filter((x) => x.h >= prefs().sleep - .25).length; out.push({ name: `Dormir ${fH(prefs().sleep)}`, type: 'Sommeil', to: 'sommeil', got: g, plan: sl.length, p: g / sl.length }); }
      if (list('moi', 'workout').length) { const m = sportMin(addDays(iso(), 1 - n), iso()), goal = prefs().sport * n / 7; out.push({ name: `Bouger ${prefs().sport} min par semaine`, type: 'Sport', to: 'sport', got: m, plan: goal, unit: 'min', p: clamp(m / goal) }); }
    }
    for (const c of gather('challenge', scope)) out.push({ name: c.title, type: 'Défi', to: 'defis', _s: c._s, ...adherence((d) => cActive(c, d), (d) => (cDone(c, d) ? 1 : 0), n) });
    const T = gather('task', scope).filter((t) => t.due && t.due > addDays(iso(), -n) && (t.due < iso() || t.done) && t.due <= iso());
    if (T.length) { const g = T.filter((t) => t.done && t.doneAt <= t.due).length; out.push({ name: 'Tâches faites à temps', type: 'Tâches', to: 'taches', got: g, plan: T.length, p: g / T.length }); }
    return out.filter((x) => x.p != null).sort((a, b) => a.p - b.p);
  });
  const verdict = (q, p = Math.round(q * 100) / 100) => (p >= .8 ? { t: 'Tenu', c: 'good', i: 'circle-check' } : p >= .5 ? { t: 'Fragile', c: 'warn', i: 'triangle-alert' } : { t: 'À reprendre', c: 'bad', i: 'circle-x' });

  // --- Sommeil : la nuit est rattachée au jour du réveil.
  const night = (d) => { const s = logs('moi')[d]?.s; const h = s && nightHours(s.bed, s.wake); return h ? { d, ...s, h } : null; };
  const nights = (n) => lastDays(n).map(night).filter(Boolean);
  // Moyenne d'heures de coucher : on décale à midi pour que 23:30 et 00:30 se moyennent bien.
  const avgClock = (ts) => { if (!ts.length) return '–'; const m = ts.reduce((s, t) => s + (hm(t) + 12) % 24, 0) / ts.length; const x = (m + 12) % 24; const mn = Math.round(x * 60) % 1440; return `${String(Math.floor(mn / 60)).padStart(2, '0')}:${String(mn % 60).padStart(2, '0')}`; };

  const sportMin = (a, b) => list('moi', 'workout').filter((w) => w.d >= a && w.d <= b).reduce((s, w) => s + (+w.min || 0), 0);

  // --- Argent : opérations saisies + charges fixes du mois.
  const CATS = ['Logement', 'Courses', 'Transport', 'Santé', 'Loisirs', 'Restaurants', 'Abonnements', 'Vêtements', 'Cadeaux', 'Voyages', 'Professionnel', 'Impôts', 'Autre'];
  const money = (space, mk) => cached(`mon|${space}|${mk}`, () => {
    const tx = list(space, 'tx').filter((t) => t.d.startsWith(mk)), fx = list(space, 'fixed').filter((f) => !f.off && (f.from || '0') <= mk), today = iso(), cur = monthKey(today);
    const past = (f) => mk < cur || (mk === cur && f.day <= +today.slice(8));
    const sum = (a) => a.reduce((s, x) => s + (+x.amt || 0), 0);
    const inc = sum(tx.filter((t) => t.t === 'in')) + sum(fx.filter((f) => f.t === 'in')), save = sum(tx.filter((t) => t.t === 'save')) + sum(fx.filter((f) => f.t === 'save'));
    const outTx = tx.filter((t) => t.t === 'out'), outFx = fx.filter((f) => f.t === 'out');
    const cats = {}; for (const x of [...outTx, ...outFx]) cats[x.cat || 'Autre'] = (cats[x.cat || 'Autre'] || 0) + (+x.amt || 0);
    const out = sum(outTx) + sum(outFx);
    return { inc, out, save, left: inc - out - save, cats, tx, fx, todo: fx.filter((f) => !past(f)), rate: inc ? save / inc : null, has: tx.length + fx.length > 0 };
  });

  // --- Objectifs : chiffre atteint, sinon étapes cochées.
  const goalPct = (g) => (g.target != null && g.target !== '' && +g.target !== +(g.start || 0) ? clamp(((g.cur ?? g.start ?? 0) - (g.start || 0)) / (g.target - (g.start || 0))) : g.miles?.length ? g.miles.filter((m) => m.done).length / g.miles.length : g.done ? 1 : 0);
  // Rythme attendu à ce jour, d'après la date de départ et l'échéance.
  const goalPace = (g) => { const a = g.from || g.at; if (!g.deadline || !a || a >= g.deadline) return null; const now = iso(); if (now < a) return 0; return clamp(diffDays(a, now) / diffDays(a, g.deadline)); };
  const projPct = (p) => { const st = p.steps || [], t = list(p._s || 'moi', 'task').filter((x) => x.projectId === p.id); const n = st.length + t.length; return p.status === 'fini' ? 1 : n ? (st.filter((s) => s.done).length + t.filter((x) => x.done).length) / n : 0; };

  // --- Dates à venir : anniversaires, voyages, échéances, entretien.
  const nextBday = (p) => { if (!/^\d\d\/\d\d$/.test(p.bday || '')) return null; const [d, m] = p.bday.split('/'); const y = +iso().slice(0, 4); const at = (yy) => { const last = daysInMonth(`${yy}-${m}`); return `${yy}-${m}-${String(Math.min(+d, last)).padStart(2, '0')}`; }; return at(y) >= iso() ? at(y) : at(y + 1); };
  const homeDue = (h) => (h.sort === 'entretien' ? (h.last && h.every ? addDays(h.last, +h.every) : h.at) : h.due);
  const upcoming = (scope, days = 45) => {
    const out = [], lim = addDays(iso(), days);
    for (const p of gather('person', scope)) { const b = nextBday(p); if (b) out.push({ d: b, t: `Anniversaire : ${p.title}`, i: 'cake', to: 'proches' }); }
    for (const v of gather('trip', scope)) if (v.from && v.from >= iso()) out.push({ d: v.from, t: `Départ : ${v.title}`, i: 'plane', to: 'voyages' });
    for (const h of gather('home', scope)) { const x = homeDue(h); if (x && !h.done) out.push({ d: x < iso() ? iso() : x, late: x < iso(), t: h.title, i: h.sort === 'contrat' ? 'file-text' : 'wrench', to: 'maison' }); }
    for (const g of gather('goal', scope)) if (g.deadline && goalPct(g) < 1 && g.deadline >= iso()) out.push({ d: g.deadline, t: `Échéance : ${g.title}`, i: 'target', to: 'objectifs' });
    for (const p of gather('project', scope)) if (p.deadline && p.status !== 'fini' && p.deadline >= iso()) out.push({ d: p.deadline, t: `Fin de projet : ${p.title}`, i: 'folder-kanban', to: 'projets' });
    return out.filter((x) => x.d <= lim).sort((a, b) => (a.d < b.d ? -1 : 1));
  };

  // --- Catalogue des KPI. Chaque KPI rend : valeur affichée, part atteinte (0 à 1) et historique.
  const weekDays = () => Array.from({ length: 7 }, (_, i) => addDays(monday(iso()), i));
  const KPIS = {
    score: { name: 'Score moyen, 14 jours', icon: 'zap', to: 'aujourdhui', f: (sc) => { const s = scoreSeries(14, sc), a = avg(s.map((x) => x.v)); return { val: a == null ? null : `${pct(a)} %`, p: a, s, sf: (v) => `${pct(v)} %`, max: 1, note: 'cases cochées sur prévues' }; } },
    routines: { name: 'Régularité des routines', icon: 'repeat', to: 'routines', f: (sc) => { const s = lastDays(14).map((d) => { const r = dayParts(d, sc).r; return { d, v: r[1] ? r[0] / r[1] : null }; }), a = avg(s.slice(-7).filter((x) => x.d < iso() || x.v === 1).map((x) => x.v)); return { val: a == null ? null : `${pct(a)} %`, p: a, s, sf: (v) => `${pct(v)} %`, max: 1, note: 'sur 7 jours' }; } },
    habitudes: { name: 'Habitudes tenues', icon: 'flame', to: 'habitudes', perso: 1, f: () => { const s = lastDays(14).map((d) => { let g = 0, n = 0; for (const h of list('moi', 'habit')) if (hDue(h, d)) { n++; g += hFrac(h, d); } return { d, v: n ? g / n : null }; }), a = avg(s.slice(-7).filter((x) => x.d < iso() || x.v === 1).map((x) => x.v)); return { val: a == null ? null : `${pct(a)} %`, p: a, s, sf: (v) => `${pct(v)} %`, max: 1, note: 'sur 7 jours' }; } },
    sommeil7: { name: 'Sommeil moyen, 7 nuits', icon: 'bed', to: 'sommeil', perso: 1, f: () => sleepKpi(7) },
    sommeil30: { name: 'Sommeil moyen, 30 nuits', icon: 'moon', to: 'sommeil', perso: 1, f: () => sleepKpi(30) },
    taches: { name: 'Tâches de la semaine', icon: 'list-checks', to: 'taches', f: (sc) => { const w = weekDays(), T = gather('task', sc).filter((t) => (t.due >= w[0] && t.due <= w[6]) || (t.done && t.doneAt >= w[0] && t.doneAt <= w[6])), g = T.filter((t) => t.done).length; return { val: T.length ? `${g} / ${T.length}` : null, p: T.length ? g / T.length : null, seg: [g, T.length], s: lastDays(14).map((d) => ({ d, v: gather('task', sc).filter((t) => t.done && t.doneAt === d).length })), sf: (v) => plural(v, 'faite'), note: 'faites sur prévues' }; } },
    retard: { name: 'Tâches en retard', icon: 'triangle-alert', to: 'taches', f: (sc) => { const n = gather('task', sc).filter((t) => !t.done && t.due && t.due < iso()).length, all = gather('task', sc).filter((t) => !t.done).length; return { val: all || n ? String(n) : null, p: all ? 1 - n / all : null, tone: n ? 'bad' : 'good', note: n ? 'à replanifier ou à supprimer' : 'rien en retard' }; } },
    sport: { name: 'Sport cette semaine', icon: 'dumbbell', to: 'sport', perso: 1, f: () => { const w = weekDays(), m = sportMin(w[0], w[6]), goal = prefs().sport; return { val: list('moi', 'workout').length ? `${m} min` : null, p: clamp(m / goal), s: lastDays(14).map((d) => ({ d, v: sportMin(d, d) })), sf: (v) => `${v} min`, note: `objectif ${goal} min` }; } },
    humeur: { name: 'Humeur moyenne', icon: 'smile', to: 'aujourdhui', perso: 1, f: () => lvlKpi('mood') },
    energie: { name: 'Énergie moyenne', icon: 'battery-medium', to: 'aujourdhui', perso: 1, f: () => lvlKpi('energy') },
    reste: { name: 'Reste du mois', icon: 'coins', to: 'argent', f: (sc) => { const m = money(sc === 'duo' ? 'duo' : 'moi', monthKey(iso())); return { val: m.has ? eur(m.left) : null, p: m.inc ? clamp(m.left / m.inc) : null, tone: m.left < 0 ? 'bad' : '', s: monthsBack(6).map((k) => ({ d: k + '-01', v: Math.max(0, money(sc === 'duo' ? 'duo' : 'moi', k).left) })), sf: (v) => eur(v), note: m.inc ? `sur ${eur(m.inc)} de revenus` : 'après charges et dépenses' }; } },
    epargne: { name: 'Taux d’épargne', icon: 'piggy-bank', to: 'argent', f: (sc) => { const k = sc === 'duo' ? 'duo' : 'moi', m = money(k, monthKey(iso())); return { val: m.rate == null ? null : `${pct(m.rate)} %`, p: m.rate, s: monthsBack(6).map((q) => ({ d: q + '-01', v: money(k, q).rate || 0 })), sf: (v) => `${pct(v)} %`, note: `${eur(m.save)} ce mois-ci` }; } },
    objectifs: { name: 'Objectifs, avancement', icon: 'target', to: 'objectifs', f: (sc) => { const g = list(sc === 'duo' ? 'duo' : 'moi', 'goal'), a = avg(g.map(goalPct)); return { val: a == null ? null : `${pct(a)} %`, p: a, seg: [g.filter((x) => goalPct(x) >= 1).length, g.length], note: plural(g.length, 'objectif') }; } },
    livres: { name: 'Lectures de l’année', icon: 'book', to: 'bibliotheque', f: (sc) => { const y = iso().slice(0, 4), b = list(sc === 'duo' ? 'duo' : 'moi', 'book').filter((x) => x.type === 'livre'), n = b.filter((x) => x.doneAt?.startsWith(y)).length, goal = prefs().books; return { val: b.length ? `${n} / ${goal}` : null, p: clamp(n / goal), seg: [n, goal], note: 'livres terminés' }; } },
    serie: { name: 'Meilleure série en cours', icon: 'flame', to: 'habitudes', perso: 1, f: () => { const b = list('moi', 'habit').filter((h) => !h.off).map((h) => [habitStreak(h), h.title]).sort((x, y) => y[0] - x[0])[0]; return { val: b ? plural(b[0], 'jour') : null, p: b ? clamp(b[0] / 30) : null, note: b ? b[1] : '' }; } },
    annee: { name: 'Année écoulée', icon: 'hourglass', to: 'annee', f: () => { const p = LP.yearPct(), t = iso(); return { val: `${pct(p)} %`, p, note: `${plural(diffDays(t, `${+t.slice(0, 4) + 1}-01-01`), 'jour')} avant ${+t.slice(0, 4) + 1}` }; } },
  };
  const monthsBack = (n) => Array.from({ length: n }, (_, i) => addMonths(monthKey(iso()), i - n + 1));
  const sleepKpi = (n) => { const x = nights(n), a = avg(x.map((y) => y.h)), goal = prefs().sleep; return { val: a == null ? null : fH(a), p: a == null ? null : clamp(a / goal), s: lastDays(Math.min(n, 14)).map((d) => ({ d, v: night(d)?.h ?? null })), sf: fH, max: Math.max(10, goal), target: goal, note: `${plural(x.length, 'nuit notée', 'nuits notées')}, objectif ${fH(goal)}` }; };
  const lvlKpi = (k) => { const s = lastDays(14).map((d) => ({ d, v: logs('moi')[d]?.[k] || null })), a = avg(s.map((x) => x.v)); return { val: a == null ? null : `${num(a, 1)} / 5`, p: a == null ? null : a / 5, s, sf: (v) => `${v} / 5`, max: 5, note: 'sur 14 jours' }; };

  Object.assign(LP, { AREAS, area, gather, rKey, rDue, rState, rAdh, hDue, hVal, hFrac, habitStreak, adherence, cEnd, cActive, cDone, dayParts, lastDays, scoreSeries, avg, commitments, verdict, night, nights, avgClock, sportMin, CATS, money, goalPct, goalPace, projPct, nextBday, homeDue, upcoming, KPIS, weekDays, monthsBack });
})();
