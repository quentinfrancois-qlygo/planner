// Pages principales : tableau de bord, aujourd'hui, ma semaine, tâches.
window.LP = window.LP || {};
(function () {
  const L = LP, { html, Icon, S, Btn, Card, Head, Empty, Check, Seg, Tag, Verdict, Who, Auto, iso, addDays, gather, dayParts, pct, fLong, fDM, fRel, prefs, logs, patchLog, openForm, list } = L;
  const { useState } = window.preactHooks;
  const go = (r) => () => { location.hash = r; };
  const COL = { r: 'var(--c1)', h: 'var(--c2)', t: 'var(--c3)', s: 'var(--c4)' };

  // Les 4 domaines affichés en anneaux (3 dans l'espace à deux : le sommeil est personnel).
  function ringParts(d) {
    const P = dayParts(d, S.space), f = ([a, b]) => ({ p: b ? a / b : 0, txt: b ? `${L.num(a, 1)} sur ${b}` : 'rien de prévu' });
    const out = [{ name: 'Routines', c: COL.r, to: 'routines', ...f(P.r) }, { name: S.space === 'moi' ? 'Habitudes et défis' : 'Défis', c: COL.h, to: S.space === 'moi' ? 'habitudes' : 'defis', ...f(P.h) }, { name: 'Tâches', c: COL.t, to: 'taches', ...f(P.t) }];
    if (S.space === 'moi') { const n = L.night(d); out.push({ name: 'Sommeil', c: COL.s, to: 'sommeil', p: n ? L.clamp(n.h / prefs().sleep) : 0, txt: n ? L.fH(n.h) : 'pas noté' }); }
    return out;
  }

  // ---------- Tableau de bord ----------
  function Dash() {
    const [edit, setEdit] = useState(false), [n, setN] = useState(30), [more, setMore] = useState(false), t = iso(), P = dayParts(t, S.space), parts = ringParts(t), y = +t.slice(0, 4), h = new Date().getHours();
    const yy = t.slice(5, 7) === '12' ? y + 1 : y, year = list(S.space, 'year').find((x) => x.id === 'year-' + yy), left = L.diffDays(t, `${y + 1}-01-01`);
    const com = L.commitments(n, S.space), key = S.space === 'duo' ? 'kpisDuo' : 'kpis', kp = prefs()[key], up = L.upcoming(S.space);
    const who = S.space === 'duo' ? Object.keys(L.people()).map(L.nameOf).join(' et ') || 'vous deux' : prefs().nick;
    return html`<section class="hero"><svg class="scene" viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: L.SCENES[prefs().theme]() }}/>
        <div class="htxt"><p class="hd">${fLong(t)}</p><h1>${h < 5 || h >= 18 ? 'Bonsoir' : 'Bonjour'}${who ? ' ' + who : ''}</h1>
          <p class="hph">${year?.phrase ? `${yy} : ${year.phrase}` : html`<a href="#annee">Choisis la phrase qui guidera ton année ${yy}</a>`}</p>
          <p class="hcd"><b>${left}</b> ${left > 1 ? 'jours' : 'jour'} avant ${y + 1}</p>
          <${Btn} i="sun" t=${P.total ? `Continuer ${S.space === 'duo' ? 'notre' : 'ma'} journée (${L.num(P.done, 1)} sur ${P.total})` : `Préparer ${S.space === 'duo' ? 'notre' : 'ma'} journée`} k="pri" on=${go('aujourdhui')}/></div>
        <div class="hrings"><${L.Rings} parts=${parts} score=${P.score} theme=${prefs().theme}/><ul class="leg">${parts.map((p) => html`<li><a href=${'#' + p.to}><i style=${{ background: p.c }}/><span>${p.name}</span><b>${p.txt}</b></a></li>`)}</ul></div></section>
      <div class="row"><h2>${S.space === 'duo' ? 'Nos indicateurs' : 'Mes indicateurs'}</h2><${Btn} i=${edit ? 'check' : 'sliders-horizontal'} t=${edit ? 'Terminé' : 'Personnaliser'} k="gh" on=${() => setEdit(!edit)}/></div>
      <div class="kpis">${kp.map((k, i) => html`<${Kpi} k=${k} i=${i} n=${kp.length} edit=${edit} save=${(a) => L.setPrefs({ [key]: a })} all=${kp} key=${k.id}/>`)}
        ${edit && Object.entries(L.KPIS).filter(([id, d]) => !kp.some((k) => k.id === id) && !(d.perso && S.space === 'duo')).map(([id, d]) => html`<button type="button" class="kadd" onClick=${() => L.setPrefs({ [key]: [...kp, { id, st: 'anneau' }] })}><${Icon} n="plus"/>${d.name}</button>`)}</div>
      <div class="cols a">
        <${Card} t=${S.space === 'duo' ? "Est-ce qu'on fait ce qu'on a décidé ?" : "Est-ce que je fais ce que j'ai décidé ?"} sub="Prévu contre réalisé. Ce qui décroche est en haut de la liste." act=${html`<${Seg} v=${n} opts=${[[7, '7 j'], [30, '30 j'], [90, '90 j']]} set=${setN} label="Période"/>`}>
          ${com.length ? html`<ul class="com">${(more ? com : com.slice(0, 8)).map((c) => html`<li><a href=${'#' + c.to} data-tip=${`${L.num(c.got, 1)} sur ${L.num(c.plan, 0)}${c.unit ? ' ' + c.unit : ''} prévus`}><span class="cn">${c.name}<small>${c.type}${c._s === 'duo' && S.space === 'moi' ? ', à deux' : ''}</small></span><${L.Progress} p=${c.p}/><b>${pct(c.p)} %</b><${Verdict} p=${c.p}/></a></li>`)}</ul>${com.length > 8 && html`<${Btn} t=${more ? 'Réduire' : `Tout voir (${com.length})`} k="gh" on=${() => setMore(!more)}/>`}` : html`<${Empty} i="target" t="Rien à mesurer pour l'instant" s="Crée une routine ou une habitude : dès demain, tu verras ici si tu t'y tiens." a="Créer une routine" on=${() => openForm('routine')}/>`}<//>
        <${Card} t="À venir" sub="Anniversaires, voyages, échéances, entretien">
          ${up.length ? html`<ul class="up">${up.slice(0, 8).map((u) => html`<li><a href=${'#' + u.to}><span class="ui"><${Icon} n=${u.i}/></span><span class="cn">${u.t}<small>${u.late ? 'en retard' : fRel(u.d)}</small></span><time>${fDM(u.d)}</time></a></li>`)}</ul>` : html`<${Empty} i="calendar" t="Rien dans les 45 prochains jours" s="Les dates de tes voyages, proches, contrats et objectifs arrivent ici toutes seules."/>`}<//>
      </div>
      <${Card} t=${S.space === 'duo' ? 'Notre score, jour après jour' : 'Mon score, jour après jour'} sub="Score = cases cochées sur cases prévues (routines, habitudes, défis, tâches). La journée en cours s'ajoute une fois terminée."><${L.Line} s=${L.scoreSeries(30, S.space)} max=${1} sf=${(v) => pct(v) + ' %'} target=${.8} tname="cap 80 %"/><//>
      ${S.space === 'duo' && html`<${Together}/>`}`;
  }
  // Une tuile KPI : style modifiable, déplaçable, retirable.
  function Kpi({ k, i, n, edit, save, all }) {
    const def = L.KPIS[k.id]; if (!def || (def.perso && S.space === 'duo')) return null; const v = def.f(S.space), st = k.st;
    const upd = (f) => { const a = all.map((x) => ({ ...x })); f(a); save(a); };
    return html`<div class=${`kpi s-${st}`}><a href=${'#' + def.to}><span class="kn"><${Icon} n=${def.icon} s=${17}/>${def.name}</span><div class="kb"><b class=${`big ${v.tone || ''}`}>${v.val ?? '–'}</b><${L.KpiViz} st=${st} k=${v}/></div><small>${v.val == null ? 'pas encore de données' : v.note}</small></a>
      ${edit && html`<div class="ked"><select id=${'k-' + k.id} aria-label=${`Style de ${def.name}`} value=${st} onChange=${(e) => upd((a) => { a[i].st = e.target.value; })}>${L.STYLES.map(([a, b]) => html`<option value=${a} selected=${a === st}>${b}</option>`)}</select><${Btn} i="chevron-left" k="gh" label="Avancer" disabled=${!i} on=${() => upd((a) => a.splice(i - 1, 0, a.splice(i, 1)[0]))}/><${Btn} i="chevron-right" k="gh" label="Reculer" disabled=${i === n - 1} on=${() => upd((a) => a.splice(i + 1, 0, a.splice(i, 1)[0]))}/><${Btn} i="x" k="gh" label="Retirer" on=${() => upd((a) => a.splice(i, 1))}/></div>`}</div>`;
  }
  // Répartition à deux : qui a coché quoi sur 30 jours.
  function Together() {
    const from = addDays(iso(), -29), ids = Object.keys(L.people()), c = Object.fromEntries(ids.map((i) => [i, 0]));
    for (const t of list('duo', 'task')) if (t.done && t.doneAt >= from && c[t.doneBy] != null) c[t.doneBy]++;
    for (const k in logs('duo')) { const g = logs('duo')[k]; if (g.d >= from && g.r) for (const r in g.r) for (const s in g.r[r]) if (c[g.r[r][s]] != null) c[g.r[r][s]]++; }
    const tot = ids.reduce((s, i) => s + c[i], 0);
    return html`<${Card} t="Fait ensemble, 30 jours" sub="Tâches et étapes de routines partagées, selon qui les a cochées">${tot ? html`<div class="split">${ids.map((i, k) => c[i] > 0 && html`<i style=${{ flex: c[i], background: `var(--c${k + 1})` }} data-tip=${`${L.nameOf(i)} : ${c[i]}`}/>`)}</div><ul class="leg in">${ids.map((i, k) => html`<li><i style=${{ background: `var(--c${k + 1})` }}/><span>${L.nameOf(i)}</span><b>${c[i]}</b></li>`)}</ul>` : html`<${Empty} i="users" t="Rien de coché à deux pour l'instant" s="Crée une tâche ou une routine partagée, et répartissez-vous les étapes."/>`}<//>`;
  }

  // ---------- Aujourd'hui ----------
  const setStep = (r, d, sid, v) => patchLog(r._s, L.rKey(r, d), { r: { [r.id]: { [sid]: v ? L.me() : false } } });
  const Routine = ({ r, d }) => { const s = L.rState(r, d); return html`<div class="rt-b"><div class="rh"><b>${r.title}</b>${r.rem && r.freq === 'jour' && s.done < s.total && html`<${Tag} i="bell" t=${L.rappels.heure(r.rem)}/>`}<${Who} x=${r} sp=${r._s}/><span class="cnt">${s.done} / ${s.total}</span><${Btn} i="pencil" k="gh sm" label=${`Modifier ${r.title}`} on=${() => openForm('routine', r)}/></div>${r.steps?.map((p) => html`<${Check} key=${p.id} t=${p.t} on=${s.checks[p.id]} sub=${r._s === 'duo' && s.checks[p.id] ? `par ${L.nameOf(s.checks[p.id])}` : null} set=${(v) => setStep(r, d, p.id, v)}/>`)}</div>`; };
  const TaskRow = ({ t, late, drag }) => html`<div class=${`task p${t.prio || 2}`} draggable=${!!drag} onDragStart=${(e) => { e.dataTransfer.setData('text/plain', `${t._s || S.space}|${t.id}`); e.dataTransfer.effectAllowed = 'move'; }}><${Check} on=${t.done} t=${t.title} sub=${[late && t.due ? `prévu ${fRel(t.due)}` : '', t.projectId ? L.find(t._s || S.space, t.projectId)?.title : '', L.area(t.area)?.name, t.due && !t.done ? L.rappels.texte(t) : ''].filter(Boolean).join(', ')} set=${(v) => L.toggleTask(t, v)}/>${t.prio === '1' && !t.done && html`<${Tag} t="Haute" i="arrow-up" k="bad"/>`}<${Who} x=${t} sp=${t._s || S.space}/><${Btn} i="pencil" k="gh sm" label=${`Modifier ${t.title}`} on=${() => openForm('task', t)}/></div>`;
  const HabitRow = ({ h, d }) => { const v = L.hVal(h, d), set = (x) => patchLog('moi', d, { h: { [h.id]: x } }), st = L.habitStreak(h), sub = [st > 1 ? `${st} jours d'affilée` : '', L.hFrac(h, d) < 1 ? L.rappels.texte(h) : ''].filter(Boolean).join(', ') || null;
    if (h.mode !== 'qty') return html`<${Check} on=${v} t=${h.title} sub=${sub} set=${(x) => set(x ? 1 : 0)}/>`;
    const step = h.target >= 1000 ? 1000 : h.target >= 100 ? 10 : h.target >= 30 ? 5 : 1;
    return html`<div class=${`qty ${v >= h.target ? 'on' : ''}`}><span class="ct"><span class="tt">${h.title}</span><small>${L.num(v, 1)} / ${L.num(h.target)} ${h.unit || ''}${sub ? ', ' + sub : ''}</small><${L.Progress} p=${v / h.target} c="var(--c2)"/></span><${Btn} i="minus" label=${`Moins, ${h.title}`} disabled=${!v} on=${() => set(Math.max(0, v - step))}/><${Btn} i="plus" label=${`Plus, ${h.title}`} on=${() => set(v + step)}/></div>`; };
  const Scale = ({ v, set, label, icons, words }) => html`<div class="fld"><span class="lb">${label}${v ? html` : <b>${words[v - 1]}</b>` : ''}</span><div class="seg lvl" role="group" aria-label=${label}>${words.map((w, i) => html`<button type="button" aria-label=${w} title=${w} aria-pressed=${v === i + 1} onClick=${() => set(v === i + 1 ? null : i + 1)}>${i + 1}</button>`)}</div></div>`;

  function Today() {
    const [d, setD] = useState(iso()), sp = S.space, G = logs('moi')[d] || {}, today = iso(), P = dayParts(d, sp), R = gather('routine', sp).filter((r) => L.rDue(r, d)), n = L.night(d);
    const T = gather('task', sp).filter((t) => t.due === d || (t.done && t.doneAt === d && t.due !== d)), late = d === today ? gather('task', sp).filter((t) => !t.done && t.due && t.due < d) : [];
    const H = sp === 'moi' ? list('moi', 'habit').filter((h) => L.hDue(h, d)) : [], C = gather('challenge', sp).filter((c) => L.cActive(c, d)), slow = R.filter((r) => r.freq !== 'jour');
    const put = (o) => patchLog('moi', d, o), slp = (o) => put({ s: { ...(G.s || {}), ...o } }), none = !R.length && !T.length && !H.length && !C.length && !late.length;
    const ml = [...(prefs().mix && sp === 'moi' ? ['moi', 'duo'] : [sp])].map((s) => L.find(s, 'meals-' + L.weekKey(d))?.['d' + L.dow(d)]).filter(Boolean), meal = (k) => ml.map((m) => m[k]).filter(Boolean).join(' + ');
    return html`<${Head} t=${d === today ? "Aujourd'hui" : fLong(d)} sub=${d === today ? fLong(d) : fRel(d)}><${Btn} i="chevron-left" label="Jour précédent" on=${() => setD(addDays(d, -1))}/>${d !== today && html`<${Btn} t="Aujourd'hui" on=${() => setD(today)}/>`}<${Btn} i="chevron-right" label="Jour suivant" on=${() => setD(addDays(d, 1))}/><${Btn} i="plus" t="Tâche" k="pri" on=${() => openForm('task', null, { due: d })}/><//>
      <div class="dayp"><${L.Progress} p=${P.score || 0}/><b>${P.score == null ? 'Rien de prévu' : `${pct(P.score)} %`}</b>${P.total > 0 && html`<span>${L.num(P.done, 1)} sur ${P.total} ${P.score >= 1 ? ': journée complète, bravo' : ''}</span>`}</div>
      ${none && html`<${Card}><${Empty} i="sun" t="Ta journée est vierge" s="Commence petit : une routine de trois étapes le matin suffit pour lancer la machine." a="Créer une routine" on=${() => openForm('routine')}><${Btn} t="Ajouter une habitude" on=${() => { if (sp === 'moi') openForm('habit'); else openForm('task', null, { due: d }); }}/><//><//>`}
      <div class="cols b"><div class="stack">
        ${[['matin', 'Matin', 'sunrise'], ['midi', 'Journée', 'sun'], ['soir', 'Soir', 'moon']].map(([k, t]) => { const a = R.filter((r) => r.freq === 'jour' && (r.moment || 'midi') === k); return a.length > 0 && html`<${Card} t=${t} key=${k}>${a.map((r) => html`<${Routine} r=${r} d=${d} key=${r.id}/>`)}<//>`; })}
        ${slow.length > 0 && html`<${Card} t="Cette semaine, ce mois-ci" sub="À caser quand tu veux avant la fin de la période">${slow.map((r) => html`<${Routine} r=${r} d=${d} key=${r.id}/>`)}<//>`}
        ${(T.length > 0 || late.length > 0 || !none) && html`<${Card} t="Tâches" act=${html`<${Btn} i="plus" k="gh" label="Ajouter une tâche" on=${() => openForm('task', null, { due: d })}/>`}>${late.length > 0 && html`<p class="lt"><${Tag} i="triangle-alert" t=${L.plural(late.length, 'tâche') + ' en retard'} k="bad"/><${Btn} t="Tout passer à aujourd'hui" k="gh" on=${() => late.forEach((t) => L.patch(t._s, 'task', t.id, { due: d }))}/></p>${late.map((t) => html`<${TaskRow} t=${t} late=${true} key=${t.id}/>`)}`}${T.sort((a, b) => !!a.done - !!b.done || (a.prio || 2) - (b.prio || 2)).map((t) => html`<${TaskRow} t=${t} key=${t.id}/>`)}${!T.length && !late.length && html`<p class="sub">Aucune tâche pour ce jour.</p>`}<//>`}
      </div><div class="stack">
        ${(H.length > 0 || C.length > 0) && html`<${Card} t="Habitudes et défis">${H.map((h) => html`<${HabitRow} h=${h} d=${d} key=${h.id}/>`)}${C.map((c) => html`<${Check} key=${c.id} on=${L.cDone(c, d)} t=${c.title} sub=${`défi, jour ${L.diffDays(c.start, d) + 1} sur ${c.days}`} set=${(v) => patchLog(c._s, d, { c: { [c.id]: { [L.me()]: v } } })}/>`)}<//>`}
        ${sp === 'moi' && html`<${Card} t="Ma nuit" sub=${n ? `${L.fH(n.h)} de sommeil` : `Nuit qui se termine ce matin`}><div class="fields"><div class="fld half"><label for="s-bed">Couché à</label><input type="time" id="s-bed" value=${G.s?.bed || ''} onChange=${(e) => slp({ bed: e.target.value })}/></div><div class="fld half"><label for="s-wake">Levé à</label><input type="time" id="s-wake" value=${G.s?.wake || ''} onChange=${(e) => slp({ wake: e.target.value })}/></div></div><${Scale} label="Qualité" v=${G.s?.q} set=${(q) => slp({ q })} words=${['Très mauvaise', 'Mauvaise', 'Moyenne', 'Bonne', 'Excellente']}/><//>
          <${Card} t="Mon état"><${Scale} label="Humeur" v=${G.mood} set=${(mood) => put({ mood })} words=${['Très basse', 'Basse', 'Neutre', 'Bonne', 'Au top']}/><${Scale} label="Énergie" v=${G.energy} set=${(energy) => put({ energy })} words=${['À plat', 'Faible', 'Correcte', 'Bonne', 'Pleine']}/><div class="fld"><label for=${'j-' + d}>Trois lignes sur ma journée</label><${Auto} key=${'j' + d} id=${'j-' + d} area=${true} v=${G.j || ''} save=${(j) => put({ j })} ph="Ce qui a compté, ce que j'ai appris, ce dont je suis fier"/></div><//>`}
        <${Card} t="À table" act=${html`<a class="lk" href="#repas">Menu de la semaine</a>`}>${meal('am') || meal('mi') || meal('so') ? html`<dl class="dl">${[['am', 'Matin'], ['mi', 'Midi'], ['so', 'Soir']].map(([k, t]) => meal(k) && html`<dt>${t}</dt><dd>${meal(k)}</dd>`)}</dl>` : html`<p class="sub">Rien au menu. Planifie tes repas une fois, tu n'y penses plus de la semaine.</p>`}<//>
      </div></div>`;
  }

  // ---------- Ma semaine ----------
  function Week() {
    const [m, setM] = useState(L.monday(iso())), sp = S.space, ds = Array.from({ length: 7 }, (_, i) => addDays(m, i)), wk = L.weekKey(m), rev = logs(sp)[wk]?.rev || {}, T = gather('task', sp), ev = L.upcoming(sp, 400), today = iso();
    const drop = (d) => ({ onDragOver: (e) => e.preventDefault(), onDrop: (e) => { e.preventDefault(); const [s, id] = e.dataTransfer.getData('text/plain').split('|'); if (id && L.find(s, id)?.k === 'task') L.patch(s, 'task', id, { due: d }); } });
    const free = T.filter((t) => !t.done && !t.due), sc = L.avg(ds.filter((d) => d <= today).map((d) => dayParts(d, sp).score));
    return html`<${Head} t="Ma semaine" sub=${`Du ${fDM(ds[0])} au ${fDM(ds[6])}, semaine ${+wk.slice(6)}${sc != null ? ` : ${pct(sc)} % réalisé` : ''}`}><${Btn} i="chevron-left" label="Semaine précédente" on=${() => setM(addDays(m, -7))}/><${Btn} t="Cette semaine" on=${() => setM(L.monday(iso()))}/><${Btn} i="chevron-right" label="Semaine suivante" on=${() => setM(addDays(m, 7))}/><//>
      <div class="week">${ds.map((d) => { const P = dayParts(d, sp), a = T.filter((t) => t.due === d).sort((x, y) => !!x.done - !!y.done), w = sp === 'moi' ? list('moi', 'workout').filter((x) => x.d === d) : [], e = ev.filter((x) => x.d === d && !x.late); return html`<section class=${`day ${d === today ? 'now' : d < today ? 'past' : ''}`} key=${d} ...${drop(d)}><header><b>${L.cap(L.DAYS[L.dow(d) - 1])}</b><span>${fDM(d)}</span>${P.score != null && d <= today && html`<em>${pct(P.score)} %</em>`}</header>
        ${d <= today && P.score != null && html`<${L.Progress} p=${P.score}/>`}${e.map((x) => html`<a class="evt" href=${'#' + x.to}><${Icon} n=${x.i} s=${15}/>${x.t}</a>`)}${w.map((x) => html`<button type="button" class="evt" onClick=${() => openForm('workout', x)}><${Icon} n="dumbbell" s=${15}/>${x.type}, ${x.min} min</button>`)}
        ${a.map((t) => html`<${TaskRow} t=${t} drag=${true} key=${t.id}/>`)}${P.r[1] > 0 && html`<p class="sub sm">${L.num(P.r[0])} / ${P.r[1]} étapes de routine</p>`}<${Btn} i="plus" t="Tâche" k="gh sm" on=${() => openForm('task', null, { due: d })}/></section>`; })}
        <section class="day free" ...${drop('')}><header><b>Sans date</b></header>${free.length ? free.map((t) => html`<${TaskRow} t=${t} drag=${true} key=${t.id}/>`) : html`<p class="sub sm">Tout est planifié.</p>`}<p class="sub sm">Glisse une tâche sur un jour, ou ouvre-la pour choisir une date.</p></section></div>
      <${Card} t="Bilan de la semaine" sub="Cinq minutes le dimanche. C'est ce rituel qui fait tenir le reste.">${[['win', 'Ce dont je suis fier'], ['hard', 'Ce qui a coincé, et pourquoi'], ['focus', 'Ma priorité pour la semaine prochaine']].map(([k, t]) => html`<div class="fld" key=${k + wk}><label for=${`rev-${k}`}>${t}</label><${Auto} id=${`rev-${k}`} area=${true} rows=${2} v=${rev[k] || ''} save=${(v) => patchLog(sp, wk, { rev: { [k]: v } })}/></div>`)}<//>`;
  }

  // ---------- Tâches ----------
  function Tasks() {
    const [f, setF] = useState('todo'), [q, setQ] = useState(''), [t, setT] = useState(''), [w, setW] = useState('jour'), sp = S.space, today = iso(), end = addDays(L.monday(today), 6);
    const all = gather('task', sp).filter((x) => L.norm(x.title + ' ' + (x.note || '')).includes(L.norm(q))), open = all.filter((x) => !x.done), late = open.filter((x) => x.due && x.due < today).length;
    const quick = (e) => { e.preventDefault(); if (!t.trim()) return; L.add(sp, 'task', { title: t.trim(), prio: '2', due: w === 'jour' ? today : w === 'demain' ? addDays(today, 1) : w === 'semaine' ? end : '' }); setT(''); };
    const by = (a, b) => (a.prio || 2) - (b.prio || 2) || ((a.due || '9') < (b.due || '9') ? -1 : 1);
    const groups = f === 'done' ? [['Terminées', all.filter((x) => x.done).sort((a, b) => ((a.doneAt || '') < (b.doneAt || '') ? 1 : -1)).slice(0, 100)]] : [['En retard', open.filter((x) => x.due && x.due < today)], ["Aujourd'hui", open.filter((x) => x.due === today)], ['Cette semaine', open.filter((x) => x.due > today && x.due <= end)], ['Plus tard', open.filter((x) => x.due > end)], ['Sans date', open.filter((x) => !x.due)]];
    return html`<${Head} t="Tâches" sub=${`${L.plural(open.length, 'tâche')} à faire${late ? `, dont ${late} en retard` : ''}`}><${Btn} i="plus" t="Tâche détaillée" on=${() => openForm('task')}/><//>
      <form class="quick" onSubmit=${quick}><input type="text" id="q-task" aria-label="Nouvelle tâche" placeholder="Ajouter une tâche, puis Entrée" value=${t} onInput=${(e) => setT(e.target.value)}/><select id="q-when" aria-label="Pour quand" value=${w} onChange=${(e) => setW(e.target.value)}>${[['jour', "Aujourd'hui"], ['demain', 'Demain'], ['semaine', 'Cette semaine'], ['', 'Sans date']].map(([k, x]) => html`<option value=${k}>${x}</option>`)}</select><${Btn} i="plus" t="Ajouter" k="pri" type="submit" disabled=${S.readOnly}/></form>
      <div class="bar"><${Seg} v=${f} opts=${[['todo', 'À faire'], ['done', 'Terminées']]} set=${setF} label="Filtre"/><input type="search" id="s-task" placeholder="Rechercher" aria-label="Rechercher une tâche" value=${q} onInput=${(e) => setQ(e.target.value)}/></div>
      ${all.length || q ? groups.map(([g, a]) => a.length > 0 && html`<${Card} t=${g} sub=${L.plural(a.length, 'tâche')} key=${g}>${a.sort(f === 'done' ? () => 0 : by).map((x) => html`<${TaskRow} t=${x} late=${g !== "Aujourd'hui"} key=${x.id}/>`)}<//>`) : html`<${Card}><${Empty} i="list-checks" t="Aucune tâche" s="Vide ta tête ici : note tout, tu trieras après."/><//>`}
      ${q && !all.length && html`<p class="sub">Aucun résultat pour « ${q} ».</p>`}`;
  }
  Object.assign(L, { Dash, Today, Week, Tasks, TaskRow, HabitRow, Routine, go });
})();
