// Briques d'interface : boutons, cartes, cases, formulaires décrits par des listes de champs.
window.LP = window.LP || {};
(function () {
  const { html, Icon, S, bump, iso, fDate, find, list, add, patch, remove, me, people, nameOf, AREAS, CATS, id, DAYS, prefs } = LP;
  const { useState, useEffect, useRef } = window.preactHooks;

  const Btn = ({ i, t, on, k = '', type = 'button', label, ...p }) => html`<button type=${type} class=${`btn ${k} ${t ? '' : 'sq'}`} onClick=${on} aria-label=${label || (t ? null : 'Action')} title=${t ? null : label} ...${p}>${i && html`<${Icon} n=${i} s=${18}/>`}${t && html`<span>${t}</span>`}</button>`;
  const Card = ({ t, sub, act, k = '', children }) => html`<section class=${'card ' + k}>${(t || act) && html`<header><div>${t && html`<h2>${t}</h2>`}${sub && html`<p class="sub">${sub}</p>`}</div>${act && html`<div class="acts">${act}</div>`}</header>`}${children}</section>`;
  // Personnage de la page, seulement si le thème en a (js/amis.js)
  const Ami = () => { const qui = LP.ami(LP.prefs().theme, LP.S.route); return qui && html`<svg key=${qui} class=${'ami ' + qui} viewBox="0 0 120 130" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: LP.AMIS[qui]() }}/>`; };
  const Head = ({ t, sub, children }) => html`<div class="head"><div><h1>${t}</h1>${sub && html`<p class="sub">${sub}</p>`}</div><${Ami}/>${children && html`<div class="acts">${children}</div>`}</div>`;
  const Empty = ({ i, t, s, a, on, children }) => html`<div class="empty"><span class="ei"><${Icon} n=${i} s=${30}/></span><p><b>${t}</b>${s && html`<br/>${s}`}</p>${a && html`<${Btn} i="plus" t=${a} k="pri" on=${on}/>`}${children}</div>`;
  const Check = ({ on, set, t, sub, dis, opt, children }) => html`<label class=${`chk ${on ? 'on' : ''} ${opt ? 'opt' : ''}`}><input type="checkbox" checked=${!!on} disabled=${dis || S.readOnly} onChange=${(e) => set(e.target.checked)}/><span class="box"><${Icon} n="check" s=${16}/></span><span class="ct"><span class="tt">${t}</span>${sub && html`<small>${sub}</small>`}</span>${children}</label>`;
  const Seg = ({ v, opts, set, label, id: sid }) => html`<div class="seg" role="group" aria-label=${label} id=${sid}>${opts.map(([k, t]) => html`<button type="button" key=${k} aria-pressed=${v === k} onClick=${() => set(k)}>${t}</button>`)}</div>`;
  const Tag = ({ t, i, k = '' }) => html`<span class=${'tag ' + k}>${i && html`<${Icon} n=${i} s=${13}/>`}${t}</span>`;
  const Verdict = ({ p }) => { const v = LP.verdict(p); return html`<${Tag} t=${v.t} i=${v.i} k=${v.c}/>`; };
  const Who = ({ x, sp }) => (sp === 'duo' ? html`<${Tag} i="users" t=${nameOf(x.who)} k="duo"/>` : null);

  // Champ texte qui s'enregistre tout seul : 1 s après la dernière frappe, ou en quittant le champ.
  function Auto({ v = '', save, area, id: fid, label, ph, rows = 3, cls = '' }) {
    const [x, setX] = useState(v), foc = useRef(false), t = useRef(0), last = useRef(v), fn = useRef(save); fn.current = save;
    useEffect(() => { if (!foc.current && v !== last.current) { last.current = v; setX(v); } }, [v]);
    const flush = (y) => { clearTimeout(t.current); if (y !== last.current) { last.current = y; fn.current(y); } };
    const cur = useRef(x); cur.current = x; useEffect(() => () => flush(cur.current), []);
    const p = { id: fid, value: x, placeholder: ph, 'aria-label': label, class: cls, readOnly: S.readOnly, onFocus: () => { foc.current = true; }, onBlur: (e) => { foc.current = false; flush(e.target.value); }, onInput: (e) => { const y = e.target.value; setX(y); clearTimeout(t.current); t.current = setTimeout(() => flush(y), 1000); } };
    return area ? html`<textarea rows=${rows} ...${p}/>` : html`<input type="text" ...${p}/>`;
  }

  // ---------- Descriptions des formulaires : [nom, libellé, type, options] ----------
  const opt = (a) => a.map((x) => (Array.isArray(x) ? x : [x, x]));
  const AO = AREAS.map((a) => [a.id, a.name]);
  const rel = (sp, kind, none) => [['', none], ...list(sp, kind).map((x) => [x.id, x.title])];
  const WHO = ['who', 'Pour qui ?', 'seg', () => [['', 'Les deux'], ...Object.keys(people()).map((u) => [u, nameOf(u)])], (v, sp) => sp === 'duo'];
  const FORMS = {
    task: { n: 'une tâche', d: () => ({ prio: '2' }), f: (sp) => [['title', 'Tâche', 'text', { req: 1 }], ['due', 'Pour le', 'date', { quick: 1 }], ['rem', 'Me le rappeler à', 'time'], ['remT', 'Texte de la notification', 'text', { ph: 'Vide : son nom s’affiche' }, (v) => v.rem], ['prio', 'Priorité', 'seg', [['1', 'Haute'], ['2', 'Normale'], ['3', 'Basse']]], WHO, ['area', 'Domaine', 'select', [['', 'Aucun'], ...AO]], ['projectId', 'Projet', 'select', rel(sp, 'project', 'Aucun')], ['note', 'Note', 'area']] },
    routine: { n: 'une routine', d: () => ({ freq: 'jour', moment: 'matin', remJs: '7', remJm: 1, days: [1, 2, 3, 4, 5, 6, 7], steps: [] }), f: () => [['title', 'Nom', 'text', { req: 1, ph: 'Routine du matin' }], ['freq', 'Rythme', 'seg', [['jour', 'Par jour'], ['semaine', 'Par semaine'], ['mois', 'Par mois']]], ['days', 'Jours', 'days', null, (v) => v.freq === 'jour'], ['moment', 'Moment', 'seg', [['matin', 'Matin'], ['midi', 'Journée'], ['soir', 'Soir']], (v) => v.freq === 'jour'], ['rem', 'Me le rappeler à', 'time'], ['remT', 'Texte de la notification', 'text', { ph: 'Vide : son nom s’affiche' }, (v) => v.rem], ['remJs', 'Jour du rappel', 'select', [['1', 'Lundi'], ['2', 'Mardi'], ['3', 'Mercredi'], ['4', 'Jeudi'], ['5', 'Vendredi'], ['6', 'Samedi'], ['7', 'Dimanche']], (v) => v.freq === 'semaine' && v.rem], ['remJm', 'Jour du rappel, dans le mois', 'num', { min: 1, max: 31 }, (v) => v.freq === 'mois' && v.rem], WHO, ['steps', 'Étapes à cocher', 'steps', { req: 1, ph: 'Boire un verre d’eau' }], ['off', 'Mettre en pause', 'toggle']] },
    project: { n: 'un projet', d: () => ({ status: 'cours', steps: [] }), f: (sp) => [['title', 'Projet', 'text', { req: 1 }], ['status', 'Statut', 'select', PSTAT], ['deadline', 'Échéance', 'date'], ['goalId', 'Sert l’objectif', 'select', rel(sp, 'goal', 'Aucun')], ['desc', 'Description', 'area'], ['steps', 'Étapes', 'steps', { ph: 'Première petite action' }]] },
    goal: { n: 'un objectif', d: () => ({ area: 'sante', from: iso(), start: 0, cur: 0, miles: [] }), f: () => [['title', 'Objectif', 'text', { req: 1, ph: 'Épargner 3 000 €' }], ['area', 'Domaine de vie', 'select', AO], ['why', 'Pourquoi c’est important', 'area'], ['start', 'Départ', 'num', { third: 1 }], ['cur', 'Aujourd’hui', 'num', { third: 1 }], ['target', 'Cible', 'num', { third: 1 }], ['unit', 'Unité', 'text', { ph: '€, km, kg, livres…', half: 1 }], ['from', 'Commence le', 'date', { half: 1 }], ['deadline', 'À atteindre le', 'date'], ['miles', 'Étapes (si l’objectif n’a pas de chiffre)', 'steps', { ph: 'Un jalon' }]] },
    habit: { n: 'une habitude', d: () => ({ mode: 'check', days: [1, 2, 3, 4, 5, 6, 7], target: 1 }), f: (sp) => [['title', 'Habitude', 'text', { req: 1, ph: 'Lire 10 minutes' }], ['mode', 'Suivi', 'seg', [['check', 'Fait ou pas'], ['qty', 'Une quantité']]], ['target', 'Cible par jour', 'num', { half: 1, req: 1 }, (v) => v.mode === 'qty'], ['unit', 'Unité', 'text', { half: 1, ph: 'verres, pages, min' }, (v) => v.mode === 'qty'], ['days', 'Jours prévus', 'days'], ['rem', 'Me le rappeler à', 'time'], ['remT', 'Texte de la notification', 'text', { ph: 'Vide : son nom s’affiche' }, (v) => v.rem], ['area', 'Domaine', 'select', [['', 'Aucun'], ...AO]], ['goalId', 'Sert l’objectif', 'select', rel(sp, 'goal', 'Aucun')], ['off', 'Mettre en pause', 'toggle']] },
    challenge: { n: 'un défi', d: () => ({ start: iso(), days: 30 }), f: () => [['title', 'Défi', 'text', { req: 1, ph: '30 jours sans sucre ajouté' }], ['start', 'Premier jour', 'date', { half: 1, req: 1 }], ['days', 'Durée en jours', 'num', { half: 1, req: 1, min: 1, max: 366 }], ['rule', 'La règle, en une phrase', 'area']] },
    workout: { n: 'une séance', d: () => ({ d: iso(), type: 'Marche', min: 30, feel: 3 }), f: () => [['type', 'Activité', 'text', { req: 1, list: ['Marche', 'Course', 'Vélo', 'Musculation', 'Natation', 'Yoga', 'Football', 'Padel', 'Randonnée', 'Étirements'] }], ['d', 'Date', 'date', { half: 1, req: 1 }], ['min', 'Durée (min)', 'num', { half: 1, req: 1, min: 1 }], ['km', 'Distance (km)', 'num', { half: 1 }], ['feel', 'Sensation', 'rate'], ['note', 'Note', 'area']] },
    bucket: { n: 'un rêve', d: () => ({ cat: 'Expérience' }), f: () => [['title', 'Avant de mourir, je veux…', 'text', { req: 1, ph: 'Voir une aurore boréale' }], ['cat', 'Catégorie', 'select', opt(['Expérience', 'Voyage', 'Apprendre', 'Créer', 'Famille', 'Dépassement', 'Autre'])], ['when', 'Idéalement en', 'num', { ph: '2027', half: 1 }], ['done', 'C’est fait !', 'toggle'], ['doneAt', 'Réalisé le', 'date', {}, (v) => v.done], ['note', 'Note ou souvenir', 'area']] },
    tx: { n: 'une opération', d: () => ({ t: 'out', d: iso(), cat: 'Courses' }), f: () => [['t', 'Type', 'seg', TT], ['amt', 'Montant (€)', 'num', { req: 1, half: 1, min: 0 }], ['d', 'Date', 'date', { req: 1, half: 1 }], ['label', 'Libellé', 'text', { req: 1 }], ['cat', 'Catégorie', 'select', opt(CATS), (v) => v.t === 'out']] },
    fixed: { n: 'une charge fixe', d: () => ({ t: 'out', day: 5, cat: 'Logement', from: iso().slice(0, 7) }), f: () => [['title', 'Libellé', 'text', { req: 1, ph: 'Loyer, salaire, abonnement…' }], ['t', 'Type', 'seg', TT], ['amt', 'Montant par mois (€)', 'num', { req: 1, half: 1, min: 0 }], ['day', 'Jour du mois', 'num', { req: 1, half: 1, min: 1, max: 31 }], ['cat', 'Catégorie', 'select', opt(CATS), (v) => v.t === 'out'], ['off', 'Arrêtée', 'toggle']] },
    saving: { n: 'une cagnotte', d: () => ({ cur: 0 }), f: () => [['title', 'Cagnotte', 'text', { req: 1, ph: 'Matelas de sécurité' }], ['cur', 'Déjà mis de côté (€)', 'num', { half: 1 }], ['target', 'Cible (€)', 'num', { half: 1, req: 1, min: 1 }], ['deadline', 'Pour le', 'date']] },
    book: { n: 'un titre', d: () => ({ type: 'livre', status: 'envie' }), f: () => [['title', 'Titre', 'text', { req: 1 }], ['by', 'Auteur, réalisateur, studio', 'text'], ['type', 'Type', 'select', BT], ['status', 'Où en es-tu ?', 'seg', BS], ['cur', 'Page ou épisode', 'num', { half: 1 }, (v) => v.status === 'cours'], ['total', 'Sur un total de', 'num', { half: 1 }, (v) => v.status === 'cours'], ['doneAt', 'Terminé le', 'date', {}, (v) => v.status === 'fini'], ['rating', 'Ta note', 'rate', {}, (v) => v.status === 'fini'], ['note', 'Ce que tu en retiens', 'area']] },
    trip: { n: 'un voyage', d: () => ({ status: 'idee', list: [] }), f: () => [['title', 'Destination', 'text', { req: 1 }], ['status', 'Statut', 'seg', [['idee', 'Envie'], ['prevu', 'Prévu'], ['fait', 'Fait']]], ['from', 'Départ', 'date', { half: 1 }], ['to', 'Retour', 'date', { half: 1 }], ['budget', 'Budget (€)', 'num', { half: 1 }], ['spent', 'Déjà dépensé (€)', 'num', { half: 1 }], ['list', 'À préparer et valise', 'steps', { ph: 'Vérifier les papiers d’identité' }], ['note', 'Notes, adresses, idées', 'area']] },
    home: { n: 'un élément', d: () => ({ sort: 'entretien', every: 90, last: iso() }), f: () => [['sort', 'Type', 'seg', HS], ['title', 'Intitulé', 'text', { req: 1, ph: 'Détartrer la cafetière' }], ['room', 'Pièce ou objet', 'text', { half: 1 }], ['cost', 'Coût (€)', 'num', { half: 1 }], ['every', 'Tous les … jours', 'num', { half: 1, req: 1, min: 1 }, (v) => v.sort === 'entretien'], ['last', 'Dernière fois', 'date', { half: 1 }, (v) => v.sort === 'entretien'], ['due', 'Échéance', 'date', {}, (v) => v.sort !== 'entretien'], ['done', 'Terminé', 'toggle', {}, (v) => v.sort === 'travaux'], ['note', 'Note (référence, artisan…)', 'area']] },
    person: { n: 'un proche', d: () => ({ every: 30, gifts: [] }), f: () => [['title', 'Prénom', 'text', { req: 1 }], ['rel', 'Lien', 'text', { half: 1, list: ['Famille', 'Ami', 'Amie', 'Collègue', 'Voisin'] }], ['bday', 'Anniversaire (JJ/MM)', 'dm', { half: 1 }], ['every', 'Prendre des nouvelles tous les … jours', 'num', { half: 1, min: 1 }], ['last', 'Dernier contact', 'date', { half: 1 }], ['gifts', 'Idées cadeaux', 'steps', { ph: 'Une idée' }], ['note', 'À retenir', 'area']] },
  };
  const PSTAT = [['idee', 'Idée'], ['cours', 'En cours'], ['pause', 'En pause'], ['fini', 'Terminé']];
  const TT = [['out', 'Dépense'], ['in', 'Revenu'], ['save', 'Épargne']];
  const BT = [['livre', 'Livre'], ['film', 'Film'], ['serie', 'Série'], ['jeu', 'Jeu'], ['podcast', 'Podcast']];
  const BS = [['envie', 'À découvrir'], ['cours', 'En cours'], ['fini', 'Terminé']];
  const HS = [['entretien', 'Entretien'], ['travaux', 'Travaux, achats'], ['contrat', 'Contrat']];

  // Ouvre un formulaire : création (id absent) ou modification.
  const openForm = (kind, x, preset, space) => { const sp = x?._s || space || S.space; const { _s, ...v } = x || {}; S.dlg = { kind, sp, id: x?.id || null, v: { ...(x ? (kind === 'routine' ? { remJs: '7', remJm: 1 } : {}) : FORMS[kind].d()), ...v, ...preset } }; bump(); };
  const closeForm = () => { S.dlg = null; bump(); };

  function Steps({ v = [], set, o, fid }) {
    const [t, setT] = useState(''); const push = () => { const parts = t.split('\n').map((s) => s.trim()).filter(Boolean); if (parts.length) { set([...v, ...parts.map((s) => ({ id: id(), t: s }))]); setT(''); } };
    // Le brouillon d'étape non validé est gardé si on enregistre directement.
    useEffect(() => { const f = (e) => { if (t.trim()) e.detail.push([fid, { id: id(), t: t.trim() }]); }; addEventListener('lp-flush', f); return () => removeEventListener('lp-flush', f); }, [t]);
    const mv = (i, d) => { const a = [...v]; const [m] = a.splice(i, 1); a.splice(i + d, 0, m); set(a); };
    return html`<div class="steps">${v.map((s, i) => html`<div class="srow" key=${s.id}><input type="text" id=${`${fid}-${s.id}`} aria-label=${`Étape ${i + 1}`} value=${s.t} onInput=${(e) => set(v.map((y) => (y.id === s.id ? { ...y, t: e.target.value } : y)))}/><${Btn} i="arrow-up" k="gh" label="Monter" disabled=${!i} on=${() => mv(i, -1)}/><${Btn} i="x" k="gh" label="Retirer" on=${() => set(v.filter((y) => y.id !== s.id))}/></div>`)}
      <div class="srow"><input type="text" id=${fid + '-new'} placeholder=${o?.ph || 'Nouvelle étape'} aria-label="Nouvelle étape" value=${t} onInput=${(e) => setT(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); push(); } }}/><${Btn} i="plus" label="Ajouter l'étape" on=${push}/></div></div>`;
  }
  // Contraintes de saisie : seulement celles qui s'appliquent. Un `pattern` vide interdirait toute saisie.
  const contraintes = (type, o, fid) => {
    const c = {};
    if (type === 'num') { c.step = 'any'; c.inputmode = 'decimal'; }
    if (type === 'dm') c.pattern = '(0[1-9]|[12][0-9]|3[01])/(0[1-9]|1[0-2])';
    if (o?.min != null) c.min = o.min;
    if (o?.max != null) c.max = o.max;
    if (o?.list) c.list = fid + '-l';
    return c;
  };
  function Field({ f, v, set, sp }) {
    const [n, label, type, o0] = f, o = typeof o0 === 'function' ? o0(sp) : o0, fid = 'f-' + n, x = v[n] ?? '', up = (y) => set({ [n]: y });
    const cls = `fld ${o?.half ? 'half' : ''} ${o?.third ? 'third' : ''}`;
    if (type === 'seg') return html`<div class=${cls}><span class="lb">${label}</span><${Seg} v=${x} opts=${o} set=${up} label=${label}/></div>`;
    if (type === 'toggle') return html`<div class=${cls}><${Check} opt=${1} on=${x} t=${label} set=${up}/></div>`;
    if (type === 'days') return html`<div class=${cls}><span class="lb">${label}</span><div class="seg days" role="group" aria-label=${label}>${DAYS.map((d, i) => html`<button type="button" aria-label=${d} aria-pressed=${(x || []).includes(i + 1)} onClick=${() => up((x || []).includes(i + 1) ? x.filter((k) => k !== i + 1) : [...(x || []), i + 1].sort())}>${d[0].toUpperCase()}</button>`)}</div></div>`;
    if (type === 'steps') return html`<div class=${cls}><span class="lb">${label}</span><${Steps} v=${x || []} set=${up} o=${o} fid=${fid}/></div>`;
    if (type === 'rate') return html`<div class=${cls}><span class="lb">${label}</span><${Rate} v=${x} set=${up} label=${label}/></div>`;
    const p = { id: fid, value: x, required: !!o?.req, placeholder: o?.ph, onInput: (e) => up(e.target.value) };
    return html`<div class=${cls}><label for=${fid}>${label}</label>${type === 'area' ? html`<textarea rows="3" ...${p}/>` : type === 'select' ? html`<select ...${p}>${o.map(([k, t]) => html`<option value=${k} selected=${k === x}>${t}</option>`)}</select>`
      : html`<input type=${type === 'date' || type === 'time' ? type : type === 'num' ? 'number' : 'text'} ...${contraintes(type, o, fid)} ...${p}/>`}
      ${o?.list && html`<datalist id=${fid + '-l'}>${o.list.map((y) => html`<option value=${y}/>`)}</datalist>`}
      ${type === 'time' && x && html`${S.rap && !S.rap.appareils.length && html`<small>Aucun appareil ne reçoit encore tes rappels : active-les dans la page Rappels.</small>`}<div class="chips"><button type="button" class="chip" onClick=${() => up('')}>Sans rappel</button></div>`}
      ${o?.quick && html`<div class="chips">${[["Aujourd'hui", iso()], ['Demain', LP.addDays(iso(), 1)], ['Lundi', LP.addDays(LP.monday(iso()), 7)], ['Sans date', '']].map(([t, d]) => html`<button type="button" class="chip" aria-pressed=${x === d} onClick=${() => up(d)}>${t}</button>`)}</div>`}</div>`;
  }
  const Rate = ({ v, set, label }) => html`<div class="rate" role="group" aria-label=${label}>${[1, 2, 3, 4, 5].map((i) => html`<button type="button" aria-label=${`${i} sur 5`} aria-pressed=${+v >= i} onClick=${() => set(+v === i ? null : i)}><${Icon} n="star" s=${22}/></button>`)}</div>`;

  function FormDialog() {
    const ref = useRef(), D = S.dlg, F = FORMS[D.kind];
    useEffect(() => { ref.current.showModal(); if (!D.id && matchMedia('(pointer:fine)').matches) ref.current.querySelector('input[type=text],input[type=number]')?.focus(); }, []);
    const set = (o) => { D.v = { ...D.v, ...o }; D.err = null; bump(); };
    // Le message s'affiche dans le formulaire : une bulle resterait cachée derrière le voile.
    const refuse = (msg, champ) => { D.err = msg; bump(); document.getElementById(champ)?.focus(); };
    const fields = F.f(D.sp).filter((f) => !f[4] || f[4](D.v, D.sp));
    const submit = (e) => {
      e.preventDefault(); const drafts = []; dispatchEvent(new CustomEvent('lp-flush', { detail: drafts }));
      const v = { ...D.v }; for (const [fid, s] of drafts) { const n = fid.slice(2); v[n] = [...(v[n] || []), s]; }
      for (const [n, label, type, o] of fields) { if (type === 'num') v[n] = v[n] === '' || v[n] == null ? null : +v[n]; if (type === 'steps') { v[n] = (v[n] || []).filter((s) => s.t.trim()); if (o?.req && !v[n].length) return refuse(`Ajoute au moins une étape dans « ${label} ».`, `f-${n}-new`); } if (type === 'text' && o?.req && !String(v[n] || '').trim()) return refuse(`Il manque : ${label}`, 'f-' + n); }
      if (D.kind === 'task' && v.rem && !v.due) return refuse('Choisis aussi une date : le rappel arrivera ce jour-là.', 'f-due');
      if (D.kind === 'book' && v.status === 'fini' && !v.doneAt) v.doneAt = iso(); if (D.kind === 'bucket' && v.done && !v.doneAt) v.doneAt = iso();
      delete v.id; if (D.id) patch(D.sp, D.kind, D.id, v); else add(D.sp, D.kind, v); closeForm();
    };
    return html`<dialog class="dlg" ref=${ref} aria-labelledby="dlg-t" onCancel=${(e) => { e.preventDefault(); closeForm(); }}><form onSubmit=${submit}>
      <header><h2 id="dlg-t">${D.id ? 'Modifier' : 'Ajouter'} ${F.n}</h2><${Btn} i="x" k="gh" label="Fermer" on=${closeForm}/></header>
      ${D.sp === 'duo' && html`<p class="note"><${Icon} n="users" s=${16}/> Visible et modifiable par vous deux.</p>`}
      <div class="fields">${fields.map((f) => html`<${Field} f=${f} v=${D.v} set=${set} sp=${D.sp} key=${f[0]}/>`)}</div>
      ${D.err && html`<p class="err" role="alert">${D.err}</p>`}
      <footer>${D.id && html`<${Btn} i="trash-2" t="Supprimer" k="gh bad" on=${() => { closeForm(); remove(D.sp, D.kind, D.id); }}/>`}<span class="sp"/><${Btn} t="Annuler" k="gh" on=${closeForm}/><${Btn} t="Enregistrer" k="pri" type="submit" disabled=${S.readOnly}/></footer></form></dialog>`;
  }
  const label = (o, k) => (o.find((x) => x[0] === k) || [])[1] || '';
  // Coche une étape dans une liste stockée sur un élément (projet, voyage, objectif…).
  const tickStep = (x, field, sid, v, kind) => patch(x._s || S.space, kind, x.id, { [field]: x[field].map((s) => (s.id === sid ? { ...s, done: v } : s)) });
  const toggleTask = (t, v) => patch(t._s || S.space, 'task', t.id, { done: v, doneAt: v ? iso() : null, doneBy: v ? me() : null });

  Object.assign(LP, { Btn, Card, Head, Empty, Check, Seg, Tag, Verdict, Who, Auto, Rate, FORMS, PSTAT, TT, BT, BS, HS, openForm, closeForm, FormDialog, label, tickStep, toggleTask });
})();
