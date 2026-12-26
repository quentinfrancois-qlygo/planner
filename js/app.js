// Coquille : menu, espaces, accueil de première ouverture, réglages, démarrage.
window.LP = window.LP || {};
(function () {
  const L = LP, { html, Icon, S, bump, Btn, Card, Head, Check, Seg, iso, prefs, setPrefs, toast } = L;
  const { useState, useEffect } = window.preactHooks;

  // [identifiant d'adresse, nom, icône, page, réservé au perso]
  const NAV = [
    ['', [['tableau', 'Tableau de bord', 'layout-dashboard', () => L.Dash], ['aujourdhui', 'Aujourd’hui', 'sun', () => L.Today], ['semaine', 'Ma semaine', 'calendar-days', () => L.Week], ['taches', 'Tâches', 'list-checks', () => L.Tasks]]],
    ['Organisation', [['routines', 'Routines', 'repeat', () => L.Routines], ['projets', 'Projets', 'folder-kanban', () => L.Projects], ['notes', 'Notes', 'notebook-pen', () => L.Notes], ['rappels', 'Rappels', 'bell', () => L.Rappels, 1]]],
    ['Vision', [['annee', 'Ton année', 'compass', () => L.Year], ['objectifs', 'Objectifs', 'target', () => L.Goals], ['bucket-list', 'Bucket list', 'sparkles', () => L.Bucket]]],
    ['Santé', [['habitudes', 'Habitudes', 'flame', () => L.Habits, 1], ['defis', 'Défis', 'trophy', () => L.Challenges], ['sport', 'Sport', 'dumbbell', () => L.Sport, 1], ['repas', 'Repas', 'utensils', () => L.Meals], ['sommeil', 'Sommeil', 'moon', () => L.Sleep, 1]]],
    ['Vie', [['argent', 'Argent', 'wallet', () => L.Money], ['bibliotheque', 'Bibliothèque', 'library', () => L.Library], ['voyages', 'Voyages', 'plane', () => L.Trips], ['maison', 'Maison', 'house', () => L.Home], ['proches', 'Proches', 'users', () => L.People]]],
    [' ', [['reglages', 'Réglages et thèmes', 'settings', () => Settings]]]];
  const PAGES = NAV.flatMap((g) => g[1]), page = (id) => PAGES.find((p) => p[0] === id) || PAGES[0];
  const setSpace = (s) => { S.space = s; if (s === 'duo' && page(S.route)[4]) location.hash = 'tableau'; bump(); };
  const syncRoute = () => { S.route = page(location.hash.slice(1))[0]; S.menu = false; if (S.space === 'duo' && page(S.route)[4]) S.space = 'moi'; bump(); scrollTo(0, 0); };

  // ---------- Aperçu d'un thème : le vrai décor et les vrais composants, en miniature ----------
  const MINI = [{ name: 'a', p: .82, c: 'var(--c1)', txt: '' }, { name: 'b', p: .6, c: 'var(--c2)', txt: '' }, { name: 'c', p: .75, c: 'var(--c3)', txt: '' }, { name: 'd', p: .9, c: 'var(--c4)', txt: '' }];
  function Themes({ cur, pick }) {
    useEffect(() => L.THEMES.forEach((t) => L.loadFonts(t.id)), []);
    return html`<div class="themes" role="group" aria-label="Choix du thème">${L.THEMES.map((t) => html`<button type="button" key=${t.id} data-lp=${t.id} aria-pressed=${cur === t.id} onClick=${() => pick(t.id)}><span class="tv"><svg class="scene" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: L.SCENES[t.id]() }}/><${L.Rings} parts=${MINI} score=${.78} theme=${t.id}/><span class="tb">${[40, 62, 55, 80, 72, 95].map((h) => html`<i style=${{ height: h + '%' }}/>`)}</span></span><span class="td"><b>${t.name}</b><em>${t.mood}</em><span>${t.desc}</span>${cur === t.id && html`<strong><${Icon} n="check" s=${16}/>Thème actif</strong>`}</span></button>`)}</div>`;
  }
  const saveNick = (nick) => setPrefs({ nick }); // le prénom vu par l'autre personne suit à la synchro (store.js)

  // ---------- Première ouverture ----------
  function Welcome() {
    const w = S.wz || (S.wz = { step: 0, nick: '', phrase: 'Je prends en main ma vie', sleep: 8, sport: 150, r: ['Routine du matin', 'Routine du soir'], h: ['Boire de l’eau'] }), up = (o) => { Object.assign(w, o); bump(); }, tog = (k, x) => up({ [k]: w[k].includes(x) ? w[k].filter((y) => y !== x) : [...w[k], x] }), y = L.planYear(), cur = document.documentElement.dataset.lp;
    const done = () => {
      const nick = w.nick.trim(); setPrefs({ theme: cur, nick, sleep: +w.sleep || 8, sport: +w.sport || 150, onboarded: true });
      if (w.phrase.trim()) L.putDoc('moi', 'year', 'year-' + y, { phrase: w.phrase.trim() });
      L.TPL_R.filter((t) => w.r.includes(t.title)).forEach((t) => L.fromTpl('moi', t)); L.TPL_H.filter((t) => w.h.includes(t[0])).forEach(L.habitTpl); S.wz = null; location.hash = 'aujourdhui'; syncRoute();
    };
    return html`<main class="wel"><div class="steps3" aria-label=${`Étape ${w.step + 1} sur 3`}>${[0, 1, 2].map((i) => html`<i class=${i <= w.step ? 'on' : ''}/>`)}</div>
      ${w.step === 0 && html`<h1>Choisis l'allure de ton life planner</h1><p class="sub">Touche un thème, toute l'application change aussitôt. Tu pourras en changer quand tu veux.</p><${Themes} cur=${cur} pick=${(id) => { L.applyTheme(id); bump(); }}/>`}
      ${w.step === 1 && html`<h1>Ton cap pour ${y}</h1><p class="sub">Tout se modifie ensuite.</p><${Card}><div class="fields"><div class="fld half"><label for="w-nick">Ton prénom</label><input type="text" id="w-nick" value=${w.nick} onInput=${(e) => up({ nick: e.target.value })}/></div><div class="fld"><label for="w-ph">Ta phrase de l'année</label><input type="text" id="w-ph" value=${w.phrase} placeholder="Je prends en main ma vie" onInput=${(e) => up({ phrase: e.target.value })}/></div><div class="fld half"><label for="w-sl">Sommeil visé (heures par nuit)</label><input type="number" id="w-sl" min="4" max="12" step="0.25" value=${w.sleep} onInput=${(e) => up({ sleep: e.target.value })}/></div><div class="fld half"><label for="w-sp">Sport visé (minutes par semaine)</label><input type="number" id="w-sp" min="0" step="10" value=${w.sport} onInput=${(e) => up({ sport: e.target.value })}/></div></div><//>`}
      ${w.step === 2 && html`<h1>Par quoi tu commences ?</h1><p class="sub">Deux ou trois choses, pas plus. Mieux vaut peu et tous les jours.</p><div class="cols b"><${Card} t="Routines">${L.TPL_R.map((t) => html`<${Check} opt=${1} key=${t.title} on=${w.r.includes(t.title)} t=${t.title} sub=${t.st.join(', ')} set=${() => tog('r', t.title)}/>`)}<//><${Card} t="Habitudes">${L.TPL_H.map((t) => html`<${Check} opt=${1} key=${t[0]} on=${w.h.includes(t[0])} t=${t[0]} sub=${t[1] === 'qty' ? `${L.num(t[2])} ${t[3]} par jour` : 'fait ou pas'} set=${() => tog('h', t[0])}/>`)}<//></div>`}
      <footer>${w.step > 0 && html`<${Btn} t="Retour" k="gh" on=${() => up({ step: w.step - 1 })}/>`}<${Btn} t="Voir avec des exemples" i="eye" k="gh" on=${enterDemo}/><span class="sp"/>${w.step < 2 ? html`<${Btn} t="Continuer" i="arrow-right" k="pri" on=${() => { up({ step: w.step + 1 }); scrollTo(0, 0); }}/>` : html`<${Btn} t="C'est parti" i="rocket" k="pri" on=${done}/>`}</footer></main>`;
  }
  // Mode exemple : données fictives en mémoire, tes vraies données ne bougent pas.
  function enterDemo() { S.demo = true; S.demoPrefs = { theme: document.documentElement.dataset.lp, onboarded: true }; location.hash = 'tableau'; syncRoute(); }
  function leaveDemo() { const th = document.documentElement.dataset.lp; S.demo = false; L.resetDemo(); if (S.phase === 'ok' && prefs().onboarded && prefs().theme !== th) setPrefs({ theme: th }); syncRoute(); }

  // Enregistre une copie des données dans le dossier Téléchargements (appelée aussi par l'essai Windows, pc/essai.js).
  // Sur iPhone et iPad, une application de l'écran d'accueil ne sait pas télécharger : on passe par « Partager », puis « Enregistrer dans Fichiers ».
  L.enregistrer = async (nom, d) => {
    if (L.APPLE) { const f = new File([JSON.stringify(d, null, 2)], nom, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
  };

  // ---------- Réglages ----------
  function Settings() {
    const p = prefs(), numF = (k, l, a) => html`<div class="fld third"><label for=${'p-' + k}>${l}</label><input type="number" id=${'p-' + k} value=${p[k]} ...${a} onChange=${(e) => +e.target.value > 0 && setPrefs({ [k]: +e.target.value })}/></div>`;
    const save = async () => {
      const d = { exporte_le: new Date().toISOString(), moi_id: S.uid, moi: { items: L.view('moi', 'items'), suivi: L.view('moi', 'log'), operations: L.view('moi', 'tx') }, a_deux: { items: L.view('duo', 'items'), suivi: L.view('duo', 'log'), operations: L.view('duo', 'tx') }, reglages: p };
      if (await L.enregistrer(`life-planner-${iso()}.json`, d)) toast('Copie enregistrée.');
    };
    return html`<${Head} t="Réglages et thèmes"/>
      <h2 class="gt">Thème</h2><${Themes} cur=${p.theme} pick=${(theme) => setPrefs({ theme })}/>
      <${Card} t="Moi et mes repères"><div class="fields"><div class="fld third"><label for="p-nick">Prénom affiché</label><input type="text" id="p-nick" value=${p.nick} onChange=${(e) => saveNick(e.target.value.trim())}/></div>${numF('sleep', 'Sommeil visé (h)', { min: 4, max: 12, step: .25 })}${numF('sport', 'Sport (min par semaine)', { min: 10, step: 10 })}${numF('books', 'Livres par an', { min: 1 })}</div><${Check} opt=${1} on=${p.mix} t="Voir aussi l'espace à deux dans mes pages perso" sub="Tâches, routines et rendez-vous partagés apparaissent dans Aujourd'hui et Ma semaine, avec une étiquette" set=${(mix) => setPrefs({ mix })}/><//>
      <${L.Duo}/><${L.Compte}/>
      <${Card} t="Application et données">${L.PC ? html`<p class="sub">Programme installé sur cet appareil. Tes données sont sur ton compte : tu les retrouves sur un autre appareil en te connectant.</p>` : L.INSTALLEE ? html`<p class="sub">L'application est installée sur cet appareil.</p>` : S.installer ? html`<p><${Btn} i="download" t="Installer sur cet appareil" k="pri" on=${async () => { const x = S.installer; S.installer = null; await x.prompt(); bump(); }}/></p>` : html`<p class="sub">${L.APPLE ? 'Pour l’installer : bouton Partager de Safari (parfois rangé derrière les trois points), puis « Sur l’écran d’accueil ».' : 'Pour l’installer : ouvre cette page dans Chrome ou Edge, puis menu du navigateur, « Installer l’application ».'}</p>`}
        <p class="acts l">${S.demo ? html`<${Btn} i="x" t="Quitter le mode exemple" on=${leaveDemo}/>` : html`<${Btn} i="eye" t="Voir avec des exemples" on=${enterDemo}/><${Btn} i="download" t="Télécharger mes données" on=${save}/>`}</p><p class="sub">La copie contient ton espace privé et l'espace à deux. La personne qui administre la base Supabase a techniquement accès aux données de tous les comptes.</p><//>`;
  }
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installer = e; bump(); }); addEventListener('appinstalled', () => { S.installer = null; bump(); });

  // ---------- Coquille ----------
  const Links = ({ g }) => g[1].filter((p) => !(p[4] && S.space === 'duo')).map(([id, n, i]) => html`<a key=${id} href=${'#' + id} aria-current=${S.route === id ? 'page' : null}><${Icon} n=${i}/><span>${id === 'annee' && S.space === 'duo' ? 'Notre année' : n}</span></a>`);
  const Spaces = () => html`<div class="spc"><${Seg} label="Espace" v=${S.space} set=${setSpace} opts=${[['moi', 'Moi'], ['duo', 'À deux']]}/></div>`;
  function App() {
    if (S.phase === 'load') return html`<div class="load"><i/><p>${S.slow ? 'La connexion est lente. Je continue d’essayer.' : 'Chargement de ton life planner'}</p></div>`;
    const bulle = S.toast && html`<${Toast}/>`;
    if (!S.demo) {
      const ecran = { anonyme: L.Connexion, secours: L.Secours }[S.phase];
      if (ecran) return html`<${ecran}/>${bulle}`;
      if (S.phase === 'config') return html`<main class="wel"><h1>Presque prêt</h1><${Card}><p>L'adresse de la base de données manque dans <b>js/config.js</b>. Les comptes marcheront dès qu'elle sera renseignée.</p><p class="acts l"><${Btn} i="eye" t="Voir avec des exemples" k="pri" on=${enterDemo}/></p><//></main>`;
      if (S.phase === 'panne') return html`<main class="wel"><h1>Connexion impossible</h1><${Card}><p>${S.panne}</p><p class="acts l"><${Btn} i="repeat" t="Réessayer" k="pri" on=${() => location.reload()}/></p><//></main>`;
      if (!prefs().onboarded) return html`<${Welcome}/>${bulle}`;
    }
    const P = page(S.route), Pg = P[3](), tabs = NAV[0][1];
    return html`<div class="app"><nav class="side" aria-label="Menu principal"><a class="logo" href="#tableau"><svg viewBox="-13 -13 26 26" width="30" height="30" aria-hidden="true"><g fill="none" stroke-width="2.6"><circle r="11" stroke="var(--c1)" stroke-dasharray="52 70"/><circle r="7" stroke="var(--c4)" stroke-dasharray="30 44"/></g><circle r="3" fill="var(--acc)"/></svg><b>Life planner</b></a><${Spaces}/>${NAV.map((g) => html`<div class="ng" key=${g[0]}>${g[0].trim() && html`<h2>${g[0]}</h2>`}<${Links} g=${g}/></div>`)}</nav>
      <div class="body"><header class="top"><span class="mob"><${Spaces}/></span></header>
        ${S.demo && html`<div class="ban"><${Icon} n="eye" s=${18}/><span>Mode exemple : données fictives, rien n'est enregistré.</span><${Btn} t="Quitter" k="sm" on=${leaveDemo}/></div>`}
        ${!S.demo && S.horsLigne && html`<div class="ban" role="status"><${Icon} n="triangle-alert" s=${18}/><span>${S.muette ? 'La base en ligne ne répond pas. Tes changements restent sur cet appareil et partiront dès son retour. Si l’application n’a pas servi depuis une semaine, la base est peut-être en pause : relance-la depuis ton compte supabase.com.' : 'Hors connexion : tes changements sont gardés sur cet appareil et partiront au retour du réseau.'}</span></div>`}
        <main key=${S.route + S.space + S.demo}><${Pg}/></main></div>
      <nav class="tabs" aria-label="Navigation rapide">${tabs.map(([id, n, i]) => html`<a href=${'#' + id} aria-current=${S.route === id ? 'page' : null}><${Icon} n=${i} s=${22}/><span>${{ tableau: 'Bord', aujourdhui: 'Jour', semaine: 'Semaine', taches: 'Tâches' }[id]}</span></a>`)}<button type="button" aria-expanded=${S.menu} aria-current=${!tabs.some((t) => t[0] === S.route) ? 'page' : null} onClick=${() => { S.menu = !S.menu; bump(); }}><${Icon} n=${S.menu ? 'x' : 'menu'} s=${22}/><span>Menu</span></button></nav>
      ${S.menu && html`<div class="sheet" onClick=${(e) => { if (e.target === e.currentTarget || e.target.closest('a')) { S.menu = false; bump(); } }}><div>${NAV.slice(1).map((g) => html`<section key=${g[0]}>${g[0].trim() && html`<h2>${g[0]}</h2>`}<div><${Links} g=${g}/></div></section>`)}</div></div>`}</div>
      ${S.dlg && html`<${L.FormDialog} key=${S.dlg.kind + (S.dlg.id || '')}/>`}${bulle}`;
  }
  const Toast = () => html`<div class="toast" role="status"><span>${S.toast.text}</span>${S.toast.act && html`<button type="button" onClick=${() => { S.toast.act.fn(); S.toast = null; bump(); }}>${S.toast.act.label}</button>`}</div>`;

  function boot() {
    // Affichée dans la page d'un autre site : on ne montre rien, pour qu'on ne puisse pas y piéger un clic.
    if (window.top !== window) { document.getElementById('root').textContent = 'Ouvre le life planner dans son propre onglet.'; return; }
    let th = 'orbite'; try { th = localStorage.getItem('lp-theme') || th; } catch (e) { /* sans gravité */ } L.applyTheme(th);
    const root = document.getElementById('root'); S.route = page(location.hash.slice(1))[0]; addEventListener('hashchange', syncRoute); L.initTips();
    L.enterDemo = enterDemo; root.textContent = ''; L.start(() => L.render(html`<${App}/>`, root)).catch(() => { S.phase = 'panne'; S.panne = 'Le service de comptes ne répond pas. Vérifie ta connexion puis recharge la page.'; bump(); });
    // Passage à minuit ou retour sur l'onglet : la journée affichée se met à jour.
    let day = iso(); const tick = () => { if (iso() !== day) { day = iso(); bump(); } }; setInterval(tick, 60000); document.addEventListener('visibilitychange', tick);
    if ('serviceWorker' in navigator && !L.PC && !window.LP_SANS_SW) { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
  }
  boot();
})();
