// Graphiques dessinés en SVG ou en HTML. Chaque marque porte « data-tip » : l'infobulle est gérée une seule fois, en bas.
window.LP = window.LP || {};
(function () {
  const { html, Icon, clamp, pct, fShort, fDate, fMon, addDays, daysInMonth, iso, num } = LP;
  const { useRef, useState, useLayoutEffect } = window.preactHooks;

  // Largeur réelle du conteneur : les textes gardent leur taille sur téléphone comme sur PC.
  function useW() {
    const ref = useRef(), [w, setW] = useState(0);
    useLayoutEffect(() => { const el = ref.current; if (!el) return; const f = () => setW(Math.floor(el.clientWidth)); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
    return [ref, w];
  }
  const arc = (r, a0, a1) => { const p = (a) => [r * Math.sin(a), -r * Math.cos(a)].map((x) => x.toFixed(2)); return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`; };
  const TAU = Math.PI * 2;

  // Anneaux du score : un anneau par domaine, le score au centre.
  function Rings({ parts, score, theme }) {
    const R = [112, 95, 78, 61];
    return html`<svg class="rings" viewBox="-130 -130 260 260" role="img" aria-label=${`Score du jour : ${score == null ? 'pas encore de case prévue' : pct(score) + ' %'}`}>
      <circle r="124" class="rback"/>
      ${parts.map((p, i) => html`<g data-tip=${`${p.name} : ${p.txt}`} key=${p.name}><path d=${arc(R[i], 0, TAU - .001)} class="rt"/>
        ${p.p > 0 && html`<path d=${arc(R[i], 0, TAU * Math.min(p.p, .9995))} fill="none" stroke=${p.c} stroke-width="12" stroke-linecap=${theme === 'chrome' || theme === 'mars' || theme === 'tokyo' ? 'butt' : 'round'}/>`}</g>`)}
      <g dangerouslySetInnerHTML=${{ __html: LP.CORES[theme]() }}/>
      <text class="rscore" y="4" text-anchor="middle">${score == null ? '–' : pct(score)}</text><text class="runit" y="22" text-anchor="middle">${score == null ? 'à lancer' : 'sur 100'}</text>
    </svg>`;
  }

  // --- Les 6 styles de KPI, au choix de l'utilisateur.
  const STYLES = [['chiffre', 'Chiffre'], ['anneau', 'Anneau'], ['jauge', 'Jauge'], ['barres', 'Barres'], ['courbe', 'Courbe'], ['segments', 'Segments']];
  function KpiViz({ st, k }) {
    const p = clamp(k.p ?? 0), tone = k.tone === 'bad' ? 'var(--bad)' : 'var(--c1)';
    if (k.val == null) return null;
    if (st === 'anneau') return html`<svg class="kv" viewBox="-50 -50 100 100" aria-hidden="true"><path d=${arc(40, 0, TAU - .001)} class="rt" stroke-width="10"/>${p > 0 && html`<path d=${arc(40, 0, TAU * Math.min(p, .9995))} fill="none" stroke=${tone} stroke-width="10" stroke-linecap="round"/>`}</svg>`;
    if (st === 'jauge') { const a = Math.PI * .7; return html`<svg class="kv" viewBox="-50 -50 100 88" aria-hidden="true"><path d=${arc(40, -a, a)} class="rt" stroke-width="9"/>${p > 0 && html`<path d=${arc(40, -a, -a + 2 * a * p)} fill="none" stroke=${tone} stroke-width="9"/>`}<g transform=${`rotate(${(-a + 2 * a * p) * 180 / Math.PI})`}><path d="M-3 6L0-31L3 6z" fill="var(--ink)"/></g><circle r="5" fill="var(--ink)"/></svg>`; }
    if (st === 'segments') { const n = k.seg ? Math.min(k.seg[1] || 1, 20) : 10, f = k.seg ? Math.round(k.seg[0] / (k.seg[1] || 1) * n) : Math.round(p * 10); return html`<div class="segs" aria-hidden="true">${Array.from({ length: n }, (_, i) => html`<i class=${i < f ? 'on' : ''}/>`)}</div>`; }
    if ((st === 'barres' || st === 'courbe') && k.s?.some((x) => x.v != null)) return st === 'barres' ? html`<${MiniBars} k=${k}/>` : html`<${MiniLine} k=${k}/>`;
    if (st === 'chiffre') return null;
    return html`<div class="meter" aria-hidden="true"><i style=${{ width: p * 100 + '%', background: tone }}/></div>`;
  }
  const MiniBars = ({ k }) => { const m = k.max || Math.max(1, ...k.s.map((x) => x.v || 0)); return html`<div class="mbars">${k.target && html`<u style=${{ bottom: k.target / m * 100 + '%' }}/>`}${k.s.map((x) => html`<span data-tip=${`${fShort(x.d)} : ${x.v == null ? 'pas noté' : k.sf(x.v)}`}><i class=${x.v == null ? 'no' : ''} style=${{ height: Math.max(3, (x.v || 0) / m * 100) + '%' }}/></span>`)}</div>`; };
  function MiniLine({ k }) { return html`<${Line} s=${k.s} max=${k.max} sf=${k.sf} h=${64} mini=${true}/>`; }

  // Courbe avec trous si une journée n'a pas de donnée, repère et valeur finale.
  // Graduations rondes (0, 1 000, 2 000…) entre deux bornes.
  const ronds = (lo, hi) => {
    const brut = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= brut - 1e-9), r = [];
    for (let v = Math.floor(lo / pas) * pas; ; v += pas) { r.push(+v.toFixed(6)); if (v >= hi - 1e-9) return r; }
  };
  // Le nom de la ligne pointillée se lit sous le graphique : posé dessus, la courbe le barrerait.
  const Repere = ({ t }) => html`<p class="refl"><i/>${t}</p>`;
  function Line({ s, min = 0, max, sf, h = 200, mini, target, tname, c = 'var(--c1)', every }) {
    const [ref, w] = useW(); const tk = max ? [0, .5, 1].map((f) => max * f) : ronds(min, Math.max(min + 1, ...s.map((x) => x.v || 0), target || 0)), lo = tk[0], top = tk[tk.length - 1], L = mini ? 4 : 12 + 7 * Math.max(...tk.map((v) => sf(v).length)), B = mini ? 4 : 24, T = mini ? 6 : 16, Rr = mini ? 6 : 14;
    const X = (i) => L + (s.length < 2 ? 0 : i / (s.length - 1) * (w - L - Rr)), Y = (v) => T + (1 - (v - lo) / (top - lo)) * (h - T - B);
    let d = '', pen = false; s.forEach((x, i) => { if (x.v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.v).toFixed(1)}`; pen = true; });
    const li = s.reduce((a, x, i) => (x.v != null ? i : a), -1), step = every || Math.ceil(s.length / Math.max(2, Math.floor(w / 86))), end = s.length - 1;
    return html`<div ref=${ref} class="plot" style=${{ height: h + 'px' }}>${w > 0 && html`<svg width=${w} height=${h} role=${mini ? 'presentation' : 'img'}>
      ${!mini && tk.map((v) => html`<g><line x1=${L} x2=${w - Rr} y1=${Y(v)} y2=${Y(v)} class="gd"/><text x=${L - 6} y=${Y(v) + 4} text-anchor="end" class="ax">${sf(v)}</text></g>`)}
      ${!mini && s.map((x, i) => (end - i) % step === 0 && html`<text x=${X(i)} y=${h - 6} text-anchor=${i === end ? 'end' : 'middle'} class="ax">${x.l || LP.fDM(x.d)}</text>`)}
      ${target != null && html`<line x1=${L} x2=${w - Rr} y1=${Y(target)} y2=${Y(target)} class="ref"/>`}
      <path d=${d} fill="none" stroke=${c} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${s.map((x, i) => x.v != null && (s[i - 1]?.v ?? null) === null && (s[i + 1]?.v ?? null) === null && html`<circle cx=${X(i)} cy=${Y(x.v)} r="3" fill=${c}/>`)}
      ${li >= 0 && html`<circle cx=${X(li)} cy=${Y(s[li].v)} r="5" fill=${c} stroke="var(--panel)" stroke-width="2"/>`}
      ${s.map((x, i) => html`<rect x=${X(i) - (w - L) / s.length / 2} y="0" width=${Math.max(2, (w - L) / s.length)} height=${h} fill="transparent" data-tip=${`${x.l || fShort(x.d)} : ${x.v == null ? 'pas noté' : sf(x.v)}`}/>`)}
    </svg>`}</div>${target != null && html`<${Repere} t=${tname}/>`}`;
  }

  // Colonnes verticales avec ligne d'objectif.
  function Cols({ s, sf, target, tname, h = 200, c = 'var(--c1)' }) {
    const [ref, w] = useW(); const top = Math.max(1, target || 0, ...s.map((x) => x.v || 0)) * 1.15, T = 18, B = 24, bw = Math.min(24, w / s.length * .62), Y = (v) => T + (1 - v / top) * (h - T - B);
    const step = Math.ceil(s.length / Math.max(1, Math.floor(w / 52))), last = s.length - 1;
    return html`<div ref=${ref} class="plot" style=${{ height: h + 'px' }}>${w > 0 && html`<svg width=${w} height=${h} role="img">
      <line x1="0" x2=${w} y1=${h - B} y2=${h - B} class="gd"/>
      ${s.map((x, i) => { const cx = (i + .5) * w / s.length, y = Y(x.v || 0), H = h - B - y, r = Math.min(4, H); return html`<g data-tip=${`${x.l || fShort(x.d)} : ${x.v == null ? 'pas noté' : sf(x.v)}`}><rect x=${cx - w / s.length / 2} y="0" width=${w / s.length} height=${h} fill="transparent"/>
        ${H > 0 && html`<path d=${`M${cx - bw / 2} ${h - B}v${-(H - r)}q0-${r} ${r}-${r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${H - r}z`} fill=${c} opacity=${i === last ? 1 : .72}/>`}
        ${(i === last || s.length <= 8) && x.v > 0 && html`<text x=${cx} y=${y - 6} text-anchor="middle" class="axv">${sf(x.v)}</text>`}
        ${(last - i) % step === 0 && html`<text x=${cx} y=${h - 6} text-anchor="middle" class="ax">${x.l}</text>`}</g>`; })}
      ${target > 0 && html`<line x1="0" x2=${w} y1=${Y(target)} y2=${Y(target)} class="ref"/>`}
    </svg>`}</div>${target > 0 && html`<${Repere} t=${tname}/>`}`;
  }

  // Fenêtre de sommeil : chaque barre va du coucher (haut) au réveil (bas).
  function SleepWindow({ days, goal, h = 260 }) {
    const [ref, w] = useW(); const rel = (t) => (LP.hm(t) + 12) % 24; // 0 = midi, 12 = minuit
    const ns = days.map((d) => LP.night(d)), ok = ns.filter(Boolean); let a = 9, b = 20;
    if (ok.length) { a = Math.min(a, ...ok.map((n) => Math.floor(rel(n.bed)))); b = Math.max(b, ...ok.map((n) => Math.ceil(rel(n.bed) + n.h))); }
    const L = 44, T = 10, B = 24, Y = (v) => T + (v - a) / (b - a) * (h - T - B), sw = (w - L) / days.length, bw = Math.min(20, sw * .6), step = Math.ceil(days.length / Math.max(1, Math.floor((w - L) / 56)));
    const ticks = []; for (let t = Math.ceil(a / 3) * 3; t <= b; t += 3) ticks.push(t);
    return html`<div ref=${ref} class="plot" style=${{ height: h + 'px' }}>${w > 0 && html`<svg width=${w} height=${h} role="img" aria-label="Heures de coucher et de réveil par nuit">
      ${ticks.map((t) => html`<g><line x1=${L} x2=${w} y1=${Y(t)} y2=${Y(t)} class="gd"/><text x=${L - 8} y=${Y(t) + 4} text-anchor="end" class="ax">${(t + 12) % 24} h</text></g>`)}
      ${days.map((d, i) => { const n = ns[i], cx = L + (i + .5) * sw; return html`<g data-tip=${n ? `${fShort(d)} : ${LP.fH(n.h)}, de ${n.bed} à ${n.wake}` : `${fShort(d)} : pas noté`}><rect x=${cx - sw / 2} y="0" width=${sw} height=${h} fill="transparent"/>
        ${n ? html`<rect x=${cx - bw / 2} y=${Y(rel(n.bed))} width=${bw} height=${Y(rel(n.bed) + n.h) - Y(rel(n.bed))} rx="4" fill=${n.h >= goal - .25 ? 'var(--c1)' : 'var(--c4)'}/>` : html`<circle cx=${cx} cy=${Y((a + b) / 2)} r="2" fill="var(--ink2)"/>`}
        ${(days.length - 1 - i) % step === 0 && html`<text x=${i === days.length - 1 ? w : cx} y=${h - 6} text-anchor=${i === days.length - 1 ? 'end' : 'middle'} class="ax">${LP.fDM(d)}</text>`}</g>`; })}
    </svg>`}</div>`;
  }

  // Roue de la vie : le mois affiché, comparé au mois précédent.
  function Radar({ axes, now, prev, onPick }) {
    const n = axes.length, R = 100, P = (i, v) => { const a = i / n * TAU; return [(Math.sin(a) * R * v / 10).toFixed(1), (-Math.cos(a) * R * v / 10).toFixed(1)]; };
    const poly = (o) => axes.map((x, i) => P(i, o?.[x.id] || 0).join(',')).join(' ');
    return html`<svg class="radar" viewBox="-165 -128 330 256" role="img" aria-label="Roue de la vie">
      ${[2.5, 5, 7.5, 10].map((v) => html`<polygon points=${axes.map((_, i) => P(i, v).join(',')).join(' ')} class="gd" fill="none"/>`)}
      ${axes.map((_, i) => html`<line x1="0" y1="0" x2=${P(i, 10)[0]} y2=${P(i, 10)[1]} class="gd"/>`)}
      ${prev && html`<polygon points=${poly(prev)} fill="none" class="ref"/>`}
      ${now && html`<polygon points=${poly(now)} fill="var(--c1)" fill-opacity=".16" stroke="var(--c1)" stroke-width="2" stroke-linejoin="round"/>`}
      ${axes.map((x, i) => { const [px, py] = P(i, now?.[x.id] || 0), [lx, ly] = P(i, 11.6), s = Math.sin(i / n * TAU); return html`<g data-tip=${`${x.name} : ${now?.[x.id] ?? 'pas noté'}${now?.[x.id] ? ' / 10' : ''}${prev?.[x.id] ? `, mois d'avant ${prev[x.id]}` : ''}`}><circle cx=${px} cy=${py} r="12" fill="transparent"/>${now?.[x.id] > 0 && html`<circle cx=${px} cy=${py} r="4.5" fill="var(--c1)" stroke="var(--panel)" stroke-width="2"/>`}
        <text x=${lx} y=${+ly + 4} text-anchor=${Math.abs(s) < .1 ? 'middle' : s > 0 ? 'start' : 'end'} class="axl">${x.name}</text></g>`; })}
    </svg>`;
  }

  // Année en pixels : une case par jour, plus la couleur est pleine, plus le score est haut.
  function YearPixels({ year, val, tip }) {
    const today = iso();
    return html`<div class="ypx">${Array.from({ length: 12 }, (_, m) => { const mk = `${year}-${String(m + 1).padStart(2, '0')}`, n = daysInMonth(mk); return html`<span class="ym">${fMon(m)}</span>${Array.from({ length: 31 }, (_, i) => { if (i >= n) return html`<i class="off"/>`; const d = `${mk}-${String(i + 1).padStart(2, '0')}`, v = d <= today ? val(d) : null; return html`<i class=${d === today ? 'now' : d > today ? 'fut' : ''} data-tip=${tip ? tip(d, v) : `${fDate(d)} : ${v == null ? (d > today ? 'à venir' : 'rien de prévu') : pct(v) + ' %'}`} style=${v == null ? null : { background: `color-mix(in oklab, var(--c1) ${Math.round(14 + v * 86)}%, var(--track))` }}/>`; })}`; })}</div>
      <p class="scale"><span>0 %</span>${[0, .25, .5, .75, 1].map((v) => html`<i style=${{ background: `color-mix(in oklab, var(--c1) ${Math.round(14 + v * 86)}%, var(--track))` }}/>`)}<span>100 %</span></p>`;
  }

  // Barres horizontales nommées, avec repère facultatif (budget, rythme attendu).
  const HBars = ({ rows, fmt }) => { const top = Math.max(1, ...rows.map((r) => Math.max(r.v, r.lim || 0))); return html`<div class="hbars">${rows.map((r) => html`<div class="hb" data-tip=${r.tip} key=${r.n}><span class="hn">${r.n}</span><span class="hv">${fmt(r.v)}${r.lim ? html`<small> / ${fmt(r.lim)}</small>` : ''}${r.lim && r.v > r.lim ? html` <b class="tag bad"><${Icon} n="triangle-alert" s=${13}/>dépassé</b>` : ''}</span><div class="ht"><i style=${{ width: r.v / top * 100 + '%', background: r.lim && r.v > r.lim ? 'var(--bad)' : r.c || 'var(--c1)' }}/>${r.lim ? html`<u style=${{ left: `calc(${r.lim / top * 100}% - 1px)` }}/>` : ''}</div></div>`)}</div>`; };

  // Barre d'avancement avec rythme attendu.
  const Progress = ({ p, pace, c }) => html`<div class="meter" role="img" aria-label=${`${pct(p)} %`}><i style=${{ width: clamp(p) * 100 + '%', background: c || 'var(--c1)' }}/>${pace != null && html`<u data-tip=${`Rythme attendu aujourd'hui : ${pct(pace)} %`} style=${{ left: `calc(${pace * 100}% - 1px)` }}/>`}</div>`;

  // Organigramme : l'année → les domaines → les objectifs → projets et habitudes reliés.
  const Tree = ({ node }) => html`<li><button type="button" class=${'node ' + (node.cls || '')} onClick=${node.go}><b>${node.t}</b>${node.s && html`<span>${node.s}</span>`}${node.p != null && html`<${Progress} p=${node.p} pace=${node.pace}/>`}</button>${node.kids?.length > 0 && html`<ul>${node.kids.map((k) => html`<${Tree} node=${k} key=${k.id}/>`)}</ul>`}</li>`;

  // --- Infobulle unique : souris, clavier et doigt.
  function initTips() {
    const el = document.createElement('div'); el.className = 'tip'; el.hidden = true; el.setAttribute('role', 'status'); document.body.append(el);
    let cur = null; const hide = () => { cur = null; el.hidden = true; };
    const show = (e) => { const t = e.target.closest?.('[data-tip]'); if (!t) return hide(); if (t !== cur) { cur = t; el.textContent = t.dataset.tip; el.hidden = false; }
      const top = document.querySelector('dialog[open]'); if (el.parentNode !== (top || document.body)) (top || document.body).append(el);
      const w = el.offsetWidth, x = Math.min(innerWidth - w - 8, Math.max(8, e.clientX - w / 2)); el.style.transform = `translate(${x}px,${Math.max(8, e.clientY - el.offsetHeight - 14)}px)`; };
    addEventListener('pointermove', show, { passive: true }); addEventListener('pointerdown', show, { passive: true }); addEventListener('scroll', hide, { passive: true, capture: true }); document.addEventListener('pointerleave', hide);
  }
  Object.assign(LP, { Rings, STYLES, KpiViz, Line, Cols, SleepWindow, Radar, YearPixels, HBars, Progress, Tree, initTips });
})();
