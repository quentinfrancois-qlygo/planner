// Les amis de la forêt (thème « Forêt de miel ») : un personnage par page, à côté du titre. Dessins originaux.
window.LP = window.LP || {};
(function () {
  const N = '#3b2212', rond = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`, ov = (x, y, a, b, f, t = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${t ? ` transform="rotate(${t} ${x} ${y})"` : ''}/>`;
  const trait = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, aplat = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const deux = (f) => f(1) + f(-1), m = (s, x) => 60 + s * x; // symétrie autour du milieu
  const yeux = (e, y, r = 2.9) => deux((s) => rond(m(s, e), y, r, N) + rond(m(s, e) + 1, y - 1, r * .32, '#fff')), joues = (e, y) => deux((s) => rond(m(s, e), y, 4.6, '#e8705a', 'opacity=".38"'));
  const echarpe = (y, l, c, c2) => aplat(`M${60 - l} ${y}c${l * .6} ${l * .42} ${l * 1.4} ${l * .42} ${l * 2} 0l3 8c-${l * .7} ${l * .5}-${l * 1.6} ${l * .5}-${l * 2 + 6} 0z`, c) + aplat(`M${60 + l * .45} ${y + 10}l9 19-10 3-8-19z`, c2);
  const AMIS = {
    // Avec son pot de miel
    ours: () => deux((s) => ov(m(s, 24), 119, 15, 9, '#8f5730') + ov(m(s, 25), 120, 8, 5, '#d9a56f') + rond(m(s, 23), 23, 10.5, '#a96b3c') + rond(m(s, 23), 23, 5.5, '#d9a56f')) + ov(60, 93, 32, 31, '#a96b3c') + ov(60, 98, 21, 22, '#d9a56f')
      + ov(60, 42, 31, 27, '#b37444') + ov(60, 52, 15, 11, '#f0cfa5') + ov(60, 47, 5.2, 3.7, N) + trait('M53 55c3 4.5 11 4.5 14 0', N, 2.2) + yeux(12, 39) + joues(20, 49) + echarpe(63, 23, '#cf3a26', '#b32d1b')
      + aplat('M45 97c-7 9-6 23 4 26h22c10-3 11-17 4-26z', '#c8703a') + aplat('M42 90h36a4 4 0 0 1 0 8H42a4 4 0 0 1 0-8z', '#d98549') + aplat('M44 91c0-8 32-8 32 0v5c0 4-5 4-5 0v7c0 4-6 4-6 0v-5c0-3-5-3-5 0v12c0 4-6 4-6 0v-12c0-3-5-3-5-1 0 3-5 3-5-1z', '#f7b32b') + deux((s) => trait(`M${m(s, 28)} 80c${s * 5} 12 ${s * -1} 22 ${s * -8} 26`, '#a96b3c', 12)),
    // Toujours en train de bondir
    tigre: () => ov(60, 126, 20, 3, 'rgba(59,34,18,.16)') + trait('M80 92c14 6 24-2 21-13s9-12 9-3', '#ef8a2c', 8) + trait('M97 90l-4-7M103 79l-7-1', N, 3) + trait('M109 72l1 4', N, 8)
      + trait('M48 98c-3 7-10 9-15 7', '#e07a1d', 12) + trait('M72 98c2 8 8 12 14 11', '#e07a1d', 12) + deux((s) => trait(`M${m(s, 18)} 76C${m(s, 31)} 70 ${m(s, 38)} 60 ${m(s, 41)} 48`, '#ef8a2c', 11.5) + trait(`M${m(s, 33)} 60l${s * 7} 4M${m(s, 27)} 67l${s * 5} 6`, N, 2.8) + rond(m(s, 24), 19, 9.5, '#ef8a2c') + rond(m(s, 24), 20, 5, '#ffe2b3'))
      + ov(60, 84, 24, 26, '#ef8a2c') + ov(60, 88, 14.5, 19, '#ffe2b3') + deux((s) => trait(`M${m(s, 23)} 80l${s * -6} 1M${m(s, 23.5)} 88l${s * -6} 0M${m(s, 22)} 96l${s * -5}-1`, N, 2.8) + trait(`M${m(s, 30)} 36l${s * -8} 2M${m(s, 29)} 45l${s * -8}-1`, N, 2.8)) + ov(60, 38, 30.5, 25.5, '#f29a3f')
      + trait('M60 14v10M51 15l2 7M69 15l-2 7', N, 3) + deux((s) => trait(`M${m(s, 30)} 36l${s * -8} 2M${m(s, 29)} 44l${s * -8}-1`, N, 2.8) + rond(m(s, 7), 47, 9, '#fff1d6')) + aplat('M51 51c1 13 17 13 18 0-6 3-12 3-18 0z', '#8a2b1c') + ov(60, 57.5, 4.5, 3, '#ee8a7a') + aplat('M55 40h10c0 4-3 6-5 6s-5-2-5-6z', '#c4524a') + yeux(12, 34, 3.2) + echarpe(60, 21, '#2374b8', '#1b5f99'),
    // Un peu mélancolique, avec sa marguerite
    ane: () => trait('M86 104c10 2 13 8 11 15', '#9b9088', 4) + ov(97, 119, 3.6, 6, '#5b4a41') + ov(60, 98, 29, 25, '#9b9088') + ov(60, 104, 18, 17, '#cbc0b3') + deux((s) => ov(m(s, 25), 117, 13, 9, '#9b9088') + ov(m(s, 31), 119, 7, 7, '#5b4a41') + ov(m(s, 31), 45, 8.5, 25, '#9b9088', s * -20) + ov(m(s, 31), 47, 4.5, 18, '#e0bfb0', s * -20))
      + ov(60, 40, 23, 25, '#aba097') + ov(60, 59, 20.5, 14.5, '#e2d8cb') + aplat('M50 20c-2-10 4-15 10-15s13 4 11 15c-1 7-4 11-7 14-1-4-2-6-4-7-2 2-3 3-4 6-3-3-5-7-6-13z', '#5b4a41') + deux((s) => ov(m(s, 7), 57, 1.9, 2.6, '#6e6259') + rond(m(s, 12), 42, 3.6, N) + aplat(`M${m(s, 12) - 6} 41a6 5 0 0 1 12 0z`, '#978c83')) + trait('M53 68c4-3 10-3 14 0', '#6e6259', 2.2) + echarpe(74, 20, '#6b5bbd', '#57489f')
      + `<g transform="translate(37 24)">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cy="-6" rx="3.2" ry="5" fill="#fff" transform="rotate(${a})"/>`).join('')}<circle r="3.6" fill="#f7b32b"/></g>`,
    // Tout petit, avec son gland
    cochon: () => trait('M82 104c8-1 8-9 3-8s-2 9 5 7', '#e88f88', 3) + deux((s) => ov(m(s, 12), 119, 10, 6.5, '#e88f88') + aplat(`M${m(s, 23)} 56C${m(s, 32)} 46 ${m(s, 32)} 34 ${m(s, 27)} 30C${m(s, 18)} 32 ${m(s, 10)} 40 ${m(s, 8)} 46z`, '#f3a6a0') + aplat(`M${m(s, 21)} 51C${m(s, 27)} 44 ${m(s, 27)} 38 ${m(s, 25)} 35C${m(s, 19)} 38 ${m(s, 14)} 42 ${m(s, 12)} 46z`, '#e27e79')) + ov(60, 101, 22, 21, '#f3a6a0') + ov(60, 105, 14, 15, '#fbd3cd')
      + ov(60, 66, 27, 24, '#f8b8b1') + yeux(12, 62) + joues(19, 72) + ov(60, 72, 10, 7.4, '#ea8d86') + deux((s) => ov(m(s, 3.6), 72, 1.6, 2.5, '#9c4a47')) + trait('M55 82c3 2.6 7 2.6 10 0', '#9c4a47', 2.2) + echarpe(84, 17, '#4f8a3a', '#3f7230')
      + aplat('M53 104c-1 9 4 13 7 15 3-2 8-6 7-15z', '#d99a4a') + aplat('M50 105c0-7 20-7 20 0z', '#8a5a2c') + trait('M60 100v-3', '#8a5a2c', 2.6) + deux((s) => trait(`M${m(s, 19)} 95c${s * 2} 7 ${s * -3} 13 ${s * -10} 14`, '#f3a6a0', 8)),
    // Jardinier très organisé
    lapin: () => deux((s) => ov(m(s, 14), 24, 8.5, 24, '#d9c4a3', s * 9) + ov(m(s, 14), 26, 4.4, 18, '#efb9a8', s * 9) + ov(m(s, 17), 120, 15, 7.5, '#cdb48e')) + ov(60, 98, 23, 24, '#d9c4a3') + ov(60, 102, 14.5, 18, '#fbf0dc') + ov(60, 58, 26, 22, '#e6d5b8') + yeux(11, 54) + joues(18, 64)
      + deux((s) => trait(`M${m(s, 14)} 64l${s * 13}-2M${m(s, 14)} 67l${s * 12} 3`, '#a78d66', 1.4) + rond(m(s, 5), 66, 6.6, '#fbf0dc')) + aplat('M56 70h8v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1z', '#fff') + trait('M60 71v5', '#d9c4a3', 1.2) + aplat('M55.500 59h9c0 3-2.500 5-4.500 5s-4.500-2-4.500-5z', '#e0776c') + echarpe(77, 19, '#e09a12', '#c07f05')
      + trait('M41 92c-5 8-3 15 4 18', '#cdb48e', 9) + `<g transform="rotate(24 92 84)">${trait('M92 68c-1-7-6-9-8-9M92 68c0-8 1-11 2-13M92 68c2-6 6-8 9-8', '#4f8a3a', 3.4)}${aplat('M84 71c0-6 16-6 16 0 0 12-5 24-8 31-3-7-8-19-8-31z', '#ee7a1f')}${trait('M85 77h5M99 83h-5M88 90h4', '#c75c10', 1.8)}</g>` + trait('M78 92c4 2 8 1 11-3', '#d9c4a3', 9),
  };
  // Qui se trouve où. Deux pages voisines n'ont jamais le même.
  const OU = { aujourdhui: 'tigre', semaine: 'lapin', taches: 'ane', routines: 'ours', projets: 'lapin', notes: 'ane', rappels: 'cochon', annee: 'ours', objectifs: 'tigre', 'bucket-list': 'cochon', habitudes: 'lapin', defis: 'ours', sport: 'tigre', repas: 'ours', sommeil: 'ane', argent: 'cochon', bibliotheque: 'ours', voyages: 'tigre', maison: 'lapin', proches: 'cochon', reglages: 'ours' };
  LP.AMIS = AMIS; LP.ami = (theme, page) => (theme === 'miel' ? OU[page] : null);
})();
