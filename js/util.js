// Outils de base : dates locales, formats français, typographie, petits utilitaires.
window.LP = window.LP || {};
(function () {
  const p2 = (n) => String(n).padStart(2, '0');
  // Les dates circulent partout sous la forme « AAAA-MM-JJ », en heure locale.
  const iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
  const dow = (s) => toDate(s).getDay() || 7; // 1 = lundi … 7 = dimanche
  const monday = (s) => addDays(s, 1 - dow(s));
  // Numéro de semaine ISO : la semaine appartient à l'année de son jeudi.
  const weekKey = (s) => {
    const th = addDays(monday(s), 3), y = th.slice(0, 4);
    return `${y}-W${p2(1 + Math.floor(diffDays(y + '-01-01', th) / 7))}`;
  };
  const monthKey = (s) => s.slice(0, 7);
  const addMonths = (mk, n) => { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + n, 1, 12); return iso(d).slice(0, 7); };
  const daysInMonth = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); };

  const DF = (o) => new Intl.DateTimeFormat('fr-FR', o);
  const F = { long: DF({ weekday: 'long', day: 'numeric', month: 'long' }), short: DF({ weekday: 'short', day: 'numeric', month: 'short' }), dm: DF({ day: 'numeric', month: 'short' }), month: DF({ month: 'long', year: 'numeric' }), mon: DF({ month: 'short' }), monl: DF({ month: 'long' }) };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fDate = (s) => (s ? s.split('-').reverse().join('/') : ''); // JJ/MM/AAAA
  const fLong = (s) => cap(F.long.format(toDate(s)));
  const fShort = (s) => F.short.format(toDate(s));
  const fDM = (s) => F.dm.format(toDate(s));
  const fMonth = (mk) => cap(F.month.format(toDate(mk + '-01')));
  const fMon = (i) => F.mon.format(new Date(2027, i, 5, 12));
  const fMonL = (i) => cap(F.monl.format(new Date(2027, i, 5, 12)));
  const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  // Date relative : « aujourd'hui », « demain », « dans 4 jours », « il y a 3 jours ».
  const fRel = (s) => {
    const n = diffDays(iso(), s);
    if (n === 0) return 'aujourd’hui'; if (n === 1) return 'demain'; if (n === -1) return 'hier';
    if (n > 1 && n < 7) return DAYS[dow(s) - 1]; if (n < 0 && n > -31) return `il y a ${-n} jours`;
    if (n >= 7 && n < 60) return `dans ${n} jours`; return fDate(s);
  };
  const num = (v, d = 0) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d }).format(v || 0);
  const eur = (v, d = 0) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: d, minimumFractionDigits: d }).format(v || 0);
  const fH = (h) => { if (h == null) return '–'; const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${p2(m % 60)}`; };
  const pct = (v) => Math.round((v || 0) * 100);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const plural = (n, s, p) => `${num(n)} ${Math.abs(n) >= 2 ? (p || s + 's') : s}`;
  // Heures « HH:MM » → heures décimales ; durée d'une nuit qui passe minuit.
  const hm = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
  const nightHours = (bed, wake) => (bed && wake ? (hm(wake) - hm(bed) + 24) % 24 : null);
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Part de l'année écoulée (0 à 1).
  const yearPct = () => { const t = iso(), y = t.slice(0, 4); return (diffDays(y + '-01-01', t) + 1) / (diffDays(y + '-01-01', (+y + 1) + '-01-01')); };

  // Typographie française appliquée à l'affichage : espaces insécables et apostrophes courbes.
  const typo = (s) => s.replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/([A-Za-zÀ-ÿ])'(?=[A-Za-zÀ-ÿ])/g, '$1’');
  const { h, render, Fragment } = window.preact;
  const T = (c) => (typeof c === 'string' ? typo(c) : Array.isArray(c) ? c.map(T) : c);
  const TP = ['placeholder', 'title', 'aria-label', 'data-tip'];
  // Preact échappe lui-même tous les textes : une donnée saisie ne devient jamais du code.
  const html = window.htm.bind((tag, props, ...kids) => {
    if (props && typeof tag === 'string') for (const k of TP) if (typeof props[k] === 'string') props[k] = typo(props[k]);
    return h(tag, props, ...kids.map(T));
  });
  const Icon = ({ n, s = 20 }) => h('svg', { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ic', dangerouslySetInnerHTML: { __html: LP.ICONS[n] || LP.ICONS.circle } });

  Object.assign(LP, { iso, toDate, addDays, diffDays, dow, monday, weekKey, monthKey, addMonths, daysInMonth, cap, fDate, fLong, fShort, fDM, fMonth, fMon, fMonL, fRel, DAYS, num, eur, fH, pct, clamp, id, plural, hm, nightHours, norm, yearPct, typo, html, render, Fragment, Icon });
})();
