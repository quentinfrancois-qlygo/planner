// Catalogue des thèmes : nom, description, polices, décor du bandeau et « cœur » du score.
window.LP = window.LP || {};
(function () {
  const THEMES = [
    { id: 'orbite', name: 'Orbite', mood: 'Sombre et calme',
      desc: 'Poste de pilotage d’une station spatiale. Tes domaines de vie gravitent autour de ton score.',
      fonts: 'Sora:wght@400;500;600;700' },
    { id: 'chrome', name: 'Chrome', mood: 'Clair et précis',
      desc: 'Un instrument de mesure en aluminium, aiguille orange. Le plus sobre et le plus lisible.',
      fonts: 'Geist:wght@400;500;600;700' },
    { id: 'holo', name: 'Hologramme', mood: 'Clair et lumineux',
      desc: 'Verre nacré, reflets irisés, formes rondes. Le plus doux.',
      fonts: 'Unbounded:wght@400;500;600&family=Outfit:wght@400;500;600;700' },
    { id: 'mars', name: 'Colonie Mars', mood: 'Chaud et intense',
      desc: 'Dunes rouille et soleil bleu : sur Mars, les couchers de soleil sont vraiment bleus.',
      fonts: 'Big+Shoulders+Display:wght@600;700;800&family=Barlow:wght@400;500;600;700' },
    { id: 'bio', name: 'Biosphère', mood: 'Clair et organique',
      desc: 'Futur solarpunk : serres, plantes et soleil du matin. Ta journée fait pousser la plante.',
      fonts: 'Gabarito:wght@500;600;700&family=Figtree:wght@400;500;600;700' },
    { id: 'tokyo', name: 'Néo-Tokyo', mood: 'Sombre et électrique',
      desc: 'Cyberpunk : magenta, cyan, angles coupés et ville de nuit.',
      fonts: 'Oxanium:wght@500;600;700&family=Exo+2:wght@400;500;600;700' },
    // « repli » : thème enregistré à côté pour les anciens programmes PC, qui ne connaissent pas celui-ci.
    { id: 'miel', name: 'Forêt de miel', mood: 'Clair et tout doux', repli: 'bio',
      desc: 'Un ours et son pot de miel, un tigre bondissant, un âne mélancolique, un petit cochon et un lapin : un ami différent selon la page.',
      fonts: 'Baloo+2:wght@500;600;700&family=Nunito:wght@400;500;600;700' },
  ];

  // Générateur pseudo-aléatoire fixe : le décor est toujours dessiné pareil.
  const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // Décors du bandeau. Tous en 1200 × 420, ancrés à droite, côté gauche calme pour le texte.
  const SCENES = {
    orbite() {
      const r = rnd(7); let stars = '';
      for (let i = 0; i < 90; i++) stars += `<circle cx="${(r() * 1200).toFixed(0)}" cy="${(r() * 420).toFixed(0)}" r="${(r() * 1.5 + .4).toFixed(1)}" fill="#dff7f8" opacity="${(r() * .6 + .2).toFixed(2)}"/>`;
      return `<defs><linearGradient id="oA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f29a78"/><stop offset="1" stop-color="#a83d2c"/></linearGradient>
      <linearGradient id="oB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e2a33"/><stop offset="1" stop-color="#17505c"/></linearGradient><clipPath id="oC"><circle cx="524" cy="80" r="44"/></clipPath></defs>
      <rect width="1200" height="420" fill="url(#oB)"/>${stars}
      <circle cx="524" cy="80" r="44" fill="url(#oA)"/><g clip-path="url(#oC)"><path d="M504 14h90v140h-60c30-40 20-100-30-140z" fill="#7a2a20" opacity=".55"/></g>
      <ellipse cx="524" cy="80" rx="82" ry="15" fill="none" stroke="#f4c7ae" stroke-width="5" opacity=".75" transform="rotate(-18 524 80)"/>
      <path d="M0 420V372C240 318 520 300 760 330s340 62 440 90z" fill="#0b1b21"/><path d="M0 372C240 318 520 300 760 330s340 62 440 90" fill="none" stroke="#7fe3ea" stroke-width="2" opacity=".6"/>
      <g fill="none" stroke="#7fe3ea" opacity=".16"><circle cx="985" cy="210" r="205"/><circle cx="985" cy="210" r="250"/><circle cx="985" cy="210" r="300"/></g>`;
    },
    chrome() {
      let t = ''; for (let i = 0; i <= 120; i++) { const big = i % 10 === 0; t += `<rect x="${i * 10 - 1}" y="${big ? 366 : 384}" width="${big ? 2.5 : 1.4}" height="${big ? 54 : 36}" fill="#0e0f12" opacity="${big ? .8 : .35}"/>`; }
      return `<defs><linearGradient id="cA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".5" stop-color="#dfe2e6"/><stop offset="1" stop-color="#f2f4f6"/></linearGradient></defs>
      <rect width="1200" height="420" fill="url(#cA)"/><circle cx="985" cy="200" r="190" fill="#eceef1" stroke="#b9bec5"/><circle cx="985" cy="200" r="178" fill="none" stroke="#ffffff" stroke-width="3"/>
      ${t}<rect x="${Math.round((LP.yearPct ? LP.yearPct() : .5) * 1194)}" y="336" width="5" height="84" fill="#f04a00"/>`;
    },
    holo() {
      return `<defs><linearGradient id="hA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9ee"/><stop offset=".5" stop-color="#d8ccff"/><stop offset="1" stop-color="#b9f1ff"/></linearGradient>
      <linearGradient id="hB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9f1ff"/><stop offset="1" stop-color="#ffc6e6"/></linearGradient><linearGradient id="hC" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#cbbcff"/><stop offset="1" stop-color="#e9fbff"/></linearGradient></defs>
      <rect width="1200" height="420" fill="url(#hA)"/><path d="M480 420c60-190 190-120 300-230S1000-20 1200 40v380z" fill="url(#hB)" opacity=".75"/><path d="M640 420c40-120 190-90 290-170s150-150 270-120v290z" fill="url(#hC)" opacity=".8"/>
      <path d="M480 420c60-190 190-120 300-230S1000-20 1200 40" fill="none" stroke="#fff" stroke-width="3"/><path d="M640 420c40-120 190-90 290-170s150-150 270-120" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
      <circle cx="600" cy="96" r="34" fill="url(#hC)" stroke="#fff" stroke-width="2"/><circle cx="590" cy="85" r="9" fill="#fff" opacity=".9"/>`;
    },
    mars() {
      return `<defs><linearGradient id="mA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1c13"/><stop offset="1" stop-color="#b5593a"/></linearGradient><radialGradient id="mB"><stop offset="0" stop-color="#e8f7ff"/><stop offset=".25" stop-color="#8ccbe8"/><stop offset="1" stop-color="#8ccbe8" stop-opacity="0"/></radialGradient></defs>
      <rect width="1200" height="420" fill="url(#mA)"/><circle cx="516" cy="232" r="140" fill="url(#mB)" opacity=".85"/><circle cx="516" cy="232" r="18" fill="#f6fdff"/>
      <path d="M0 330l130-46 120 30 150-66 170 70 160-40 190-60 280 62v200H0z" fill="#8a3a25"/><path d="M0 372c190-60 330-20 520-14s300-54 680 6v56H0z" fill="#5f2417"/><path d="M0 404c260-40 480-10 700-18s330-22 500 2v32H0z" fill="#26100b"/>
      <g fill="#26100b"><path d="M448 360a30 30 0 0 1 60 0z"/><path d="M500 362a20 20 0 0 1 40 0z"/><rect x="556" y="322" width="3" height="40"/></g><g fill="#ffcf9b"><rect x="462" y="346" width="7" height="7"/><rect x="476" y="346" width="7" height="7"/><rect x="516" y="352" width="6" height="6"/><circle cx="557" cy="320" r="3"/></g>`;
    },
    bio() {
      return `<defs><linearGradient id="bA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe8f2"/><stop offset="1" stop-color="#f1f7cf"/></linearGradient></defs>
      <rect width="1200" height="420" fill="url(#bA)"/><circle cx="528" cy="84" r="44" fill="#ffd35c"/><path d="M0 330c160-70 300-50 460-10s300-90 740-60v160H0z" fill="#a9d58b"/>
      <g><path d="M430 338a74 74 0 0 1 148 0z" fill="#e9fbf4" opacity=".92"/><path d="M430 338a74 74 0 0 1 148 0M504 264v74M462 280c16 14 20 34 20 58M546 280c-16 14-20 34-20 58M438 312h132" fill="none" stroke="#3b9a68" stroke-width="2.5"/><path d="M490 338c-2-22-16-28-24-28 2 16 10 26 24 28zM516 338c0-28 14-36 26-38 0 20-8 34-26 38z" fill="#2f9a55"/></g>
      <path d="M0 376c220-60 420-10 640-18s380-60 560-20v82H0z" fill="#5fb36a"/><path d="M0 408c300-40 560-6 760-14s300-24 440 0v26H0z" fill="#2f8a52"/>
      <g fill="none" stroke="#1b6a3c" stroke-width="4" stroke-linecap="round"><path d="M676 362v-74"/><path d="M646 288h60" /><path d="M676 288l-26-26M676 288l26-26"/></g><circle cx="676" cy="288" r="6" fill="#1b6a3c"/>`;
    },
    tokyo() {
      const r = rnd(21); let far = '', near = '', win = '';
      for (let x = 0; x < 1200;) { const w = 34 + r() * 50, h = 60 + r() * 130; far += `<rect x="${x.toFixed(0)}" y="${(400 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`; x += w + 3; }
      for (let x = 0; x < 1200;) { const w = 50 + r() * 70, h = 26 + r() * 96, y = 420 - h; near += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}"/>`;
        for (let k = 0; k < 7; k++) win += `<rect x="${(x + 6 + r() * (w - 16)).toFixed(0)}" y="${(y + 8 + r() * (h - 14)).toFixed(0)}" width="7" height="3" fill="${r() > .5 ? '#2fe0f0' : '#ff4f9d'}"/>`; x += w + 4; }
      return `<defs><linearGradient id="tA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0a26"/><stop offset="1" stop-color="#6b1b56"/></linearGradient><linearGradient id="tB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#ff4f9d"/></linearGradient><clipPath id="tC"><circle cx="600" cy="210" r="104"/></clipPath></defs>
      <rect width="1200" height="420" fill="url(#tA)"/><g transform="translate(92 -44) scale(.69)"><g clip-path="url(#tC)"><rect x="490" y="100" width="220" height="220" fill="url(#tB)"/><g fill="#53173f"><rect x="490" y="208" width="220" height="5"/><rect x="490" y="230" width="220" height="7"/><rect x="490" y="254" width="220" height="9"/><rect x="490" y="280" width="220" height="12"/></g></g></g>
      <g fill="#3a1147">${far}</g><g fill="#130819">${near}</g>${win}`;
    },
  };

  // Forêt de miel : dessins originaux. Deux compositions : « ord » à gauche du score sur grand écran, « tel » à droite du texte sur téléphone.
  SCENES.miel = () => {
    const r = rnd(11); let coule = 'M0 0H1200V9', bois = '', x = 1200;
    while (x > 0) { const l = 26 + r() * 22, h = x > 1075 || (x > 300 && x < 520) ? 20 + r() * 20 : 11 + r() * 7, m = x - l / 2; coule += `C${(x - l * .22).toFixed(0)} 9 ${(m + l * .24).toFixed(0)} ${h.toFixed(0)} ${m.toFixed(0)} ${h.toFixed(0)}S${(x - l * .78).toFixed(0)} 9 ${(x - l).toFixed(0)} 9`; x -= l + 6 + r() * 14; coule += `H${x.toFixed(0)}`; }
    for (let i = 0; i < 29; i++) { const a = 286 + i * 33 + r() * 16, b = 288 + r() * 26, t = 24 + r() * 16; bois += `<path d="M${(a - 3).toFixed(0)} ${b.toFixed(0)}h6v70h-6z" fill="#b98d57"/><ellipse cx="${a.toFixed(0)}" cy="${b.toFixed(0)}" rx="${t.toFixed(0)}" ry="${(t * 1.25).toFixed(0)}" fill="${['#c3d08a', '#d3d78f', '#e2cd7c'][i % 3]}"/>`; }
    const abeille = (ax, ay, s, sens = 1) => `<g transform="translate(${ax} ${ay}) scale(${s * sens} ${s}) rotate(-12)"><ellipse cx="-3" cy="-11" rx="6" ry="10" fill="#fff" opacity=".9" transform="rotate(-24 -3 -11)"/><ellipse cx="5" cy="-11" rx="6" ry="10" fill="#fff" opacity=".9" transform="rotate(18 5 -11)"/><ellipse rx="14" ry="9.5" fill="#f7b92c"/><path d="M-5-8.9a14 9.5 0 0 0 0 17.8M1-9.5v19" fill="none" stroke="#3b2212" stroke-width="3.6"/><circle cx="9" cy="-2" r="1.7" fill="#3b2212"/><path d="M-14 0l-5 1" stroke="#3b2212" stroke-width="2.4" stroke-linecap="round"/></g>`;
    // Ourson de dos, assis : repère centré sous lui, ballon à la hauteur « h ».
    const ours = (ax, ay, s, sens, h) => `<g transform="translate(${ax} ${ay}) scale(${s * sens} ${s})"><path d="M-32-74C-46-124-58-${h - 50}-53-${h - 40}" fill="none" stroke="#7a4a27" stroke-width="2"/><path d="M-53-${h - 32}l-6 11h12z" fill="#a32416"/><ellipse cx="-53" cy="-${h}" rx="28" ry="34" fill="#cf3a26"/><ellipse cx="-63" cy="-${h + 13}" rx="6" ry="10" fill="#fff" opacity=".45" transform="rotate(24 -63 -${h + 13})"/>
      <g fill="#8f5730"><ellipse cx="-30" cy="-10" rx="19" ry="12"/><ellipse cx="30" cy="-10" rx="19" ry="12"/></g><ellipse cy="-40" rx="35" ry="38" fill="#a96b3c"/><path d="M-27-56c-12-4-12-14-6-22" fill="none" stroke="#a96b3c" stroke-width="13" stroke-linecap="round"/><path d="M28-56c12 4 18 14 20 24" fill="none" stroke="#9c6034" stroke-width="13" stroke-linecap="round"/>
      <g fill="#a96b3c"><circle cx="-21" cy="-118" r="11"/><circle cx="21" cy="-118" r="11"/></g><g fill="#8f5730"><circle cx="-21" cy="-118" r="5.5"/><circle cx="21" cy="-118" r="5.5"/></g><circle cy="-98" r="28" fill="#b37444"/><path d="M-25-77c14 11 36 11 50 0l3 9c-16 12-40 12-56 0z" fill="#cf3a26"/><path d="M18-68l12 24-13 2-8-22z" fill="#b32d1b"/><circle cy="-13" r="8" fill="#c58a5a"/></g>`;
    const pot = (ax, ay, s) => `<g transform="translate(${ax} ${ay}) scale(${s})"><path d="M-47-68c-18 26-14 62 12 68h70c26-6 30-42 12-68z" fill="url(#wC)"/><rect x="-55" y="-84" width="110" height="19" rx="9.5" fill="#d98549"/><path d="M-49-80c0-20 98-20 98 0v8c0 8-10 8-10 0 0-5-8-5-8 1v26c0 9-13 9-13 0v-17c0-6-9-6-9 0v7c0 8-11 8-11 0v-12c0-6-9-6-9 0v34c0 9-13 9-13 0v-32c0-7-9-7-9-1 0 7-16 7-16-3z" fill="#f7b32b"/><path d="M-35-85c14-7 40-9 58-5" fill="none" stroke="#ffe19a" stroke-width="4" stroke-linecap="round"/><path d="M0-5c-14-8-17-15-12-20 4-4 10-2 12 3 2-5 8-7 12-3 5 5 2 12-12 20z" fill="#fff1cf"/></g>`;
    const vol = (d) => `<path d="${d}" fill="none" stroke="#a86a1c" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 8" opacity=".7"/>`;
    return `<defs><linearGradient id="wA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a6"/><stop offset="1" stop-color="#fff8e2"/></linearGradient><linearGradient id="wB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3a81c"/><stop offset="1" stop-color="#ffc94a"/></linearGradient><linearGradient id="wC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8703a"/><stop offset="1" stop-color="#a4532a"/></linearGradient></defs>
      <rect width="1200" height="420" fill="url(#wA)"/><circle cx="410" cy="166" r="62" fill="#ffd873" opacity=".7"/>${bois}
      <path d="M0 356c200-44 380-34 560-14s360-40 640-8v86H0z" fill="#a7c069"/><path d="M0 392c240-34 460-20 660-24s340-22 540 2v50H0z" fill="#7f9f45"/><path d="${coule}V0z" fill="url(#wB)"/>
      <g class="ord">${vol('M404 152c-4-22 22-26 20-12s-22 2-2-14')}${vol('M414 246c8-18 28-10 18 0s-24-6-2-16')}${ours(410, 388, .86, 1, 250)}${pot(326, 394, .8)}${abeille(438, 118, .9)}${abeille(446, 224, .7)}</g>
      <g class="tel">${pot(1094, 196, .56)}${ours(1142, 210, .74, -1, 206)}${abeille(1096, 27, .62)}${abeille(1106, 104, .5, -1)}</g>
      <g fill="#fff" opacity=".9"><circle cx="250" cy="402" r="4"/><circle cx="500" cy="400" r="4"/><circle cx="762" cy="402" r="3.4"/><circle cx="1090" cy="408" r="4"/></g><g fill="#cf3a26"><circle cx="232" cy="408" r="3.6"/><circle cx="518" cy="406" r="3.6"/><circle cx="1130" cy="410" r="3.6"/></g>`;
  };

  // « Cœur » dessiné derrière le score, au centre des anneaux (repère 0,0 = centre, rayon ≈ 44).
  const CORES = {
    orbite: () => `<circle r="42" fill="#123a45"/><path d="M-42 0a42 42 0 0 0 84 0c-28 16-56 16-84 0z" fill="#0d2a33"/>`,
    chrome: () => `<circle r="43" fill="#fbfcfd" stroke="#b9bec5"/><circle r="38" fill="none" stroke="#e3e6ea" stroke-width="2"/>`,
    holo: () => `<circle r="42" fill="#fff" opacity=".92"/><path d="M-36-20a42 42 0 0 1 40-22" stroke="#cbbcff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    mars: () => `<circle r="42" fill="#26100b"/><path d="M-41 10c20-10 30 4 46 0s22-10 36-6a42 42 0 0 1-82 6z" fill="#5f2417"/>`,
    bio: () => `<circle r="42" fill="#fbfdf5"/><path d="M-39 16c22-8 52-8 78 0a42 42 0 0 1-78 0z" fill="#a9d58b"/>`,
    tokyo: () => `<path d="M-30-42H42V30L30 42H-42V-30z" fill="#130819" stroke="#12a0b8"/>`,
    miel: () => `<circle r="42" fill="#fff6dc"/><path d="M-42 0a42 42 0 0 1 84 0c-4 0-5 6-9 6s-5-9-10-9-5 14-11 14-5-15-11-15-5 8-10 8-6-12-11-12-5 18-11 18-5-10-11-10z" fill="#ffd270"/>`,
  };

  function loadFonts(id) {
    const t = THEMES.find((x) => x.id === id); if (!t || document.getElementById('f-' + id)) return;
    const l = document.createElement('link'); l.id = 'f-' + id; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + t.fonts + '&display=swap'; document.head.append(l);
  }
  function applyTheme(id) {
    if (!THEMES.some((t) => t.id === id)) id = 'orbite';
    loadFonts(id); document.documentElement.dataset.lp = id;
    try { localStorage.setItem('lp-theme', id); } catch (e) { /* stockage local indisponible : sans gravité */ }
  }
  // Enregistrer et relire le choix : « deco » porte le nouveau thème, « theme » celui que les anciens programmes sauront afficher.
  const rangerTheme = (id) => { const t = THEMES.find((x) => x.id === id); return t?.repli ? { theme: t.repli, deco: id } : { theme: id, deco: '' }; };
  const lireTheme = (p) => (THEMES.find((t) => t.repli && t.id === p.deco && t.repli === p.theme) || THEMES.find((t) => t.id === p.theme) || THEMES[0]).id;
  Object.assign(LP, { rangerTheme, lireTheme, THEMES, SCENES, CORES, applyTheme, loadFonts });
})();
