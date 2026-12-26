// Écrans des comptes : connexion, inscription, code de secours, réglages du compte et du duo.
window.LP = window.LP || {};
(function () {
  const L = LP, { html, Icon, S, bump, Btn, Card, Check, toast } = L;
  const { useState, useEffect, useRef } = window.preactHooks;
  const C = () => L.compte;

  const Marque = () => html`<svg viewBox="-13 -13 26 26" width="34" height="34" aria-hidden="true"><g fill="none" stroke-width="2.6"><circle r="11" stroke="var(--c1)" stroke-dasharray="52 70"/><circle r="7" stroke="var(--c4)" stroke-dasharray="30 44"/></g><circle r="3" fill="var(--acc)"/></svg>`;
  // Décor du thème en plein écran, la carte du formulaire par-dessus.
  function Porte({ children }) {
    return html`<main class="porte"><svg class="scene" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: L.SCENES[document.documentElement.dataset.lp]() }}/>
      <div class="ptxt"><p class="logo"><${Marque}/><b>Life planner</b></p><h1>Prends ta vie en main, un jour à la fois</h1><ul><li><${Icon} n="lock"/>Un espace privé, jamais montré à l'autre</li><li><${Icon} n="heart-handshake"/>Un espace à deux, avec la personne que tu invites</li><li><${Icon} n="smartphone"/>Le même compte sur ordinateur, tablette et téléphone</li></ul></div>
      <div class="pcarte">${children}</div></main>`;
  }
  // Petit formulaire : lance l'action, bloque le bouton pendant l'envoi, affiche l'erreur sur place.
  function useEnvoi() {
    const [e, setE] = useState({}), vivant = useRef(true); useEffect(() => () => { vivant.current = false; }, []);
    const lancer = async (f, apres) => { if (e.occupe) return; setE({ occupe: true }); const err = await f(); if (vivant.current) setE({ err }); if (!err && apres) apres(); };
    return [e, lancer, setE];
  }
  const Err = ({ t }) => (t ? html`<p class="err" role="alert"><${Icon} n="triangle-alert" s=${18}/><span>${t}</span></p>` : null);
  function Mdp({ v, set, id = 'c-mdp', label = 'Mot de passe', neuf }) {
    const [vu, setVu] = useState(false);
    return html`<div class="fld"><label for=${id}>${label}</label><div class="mdp"><input type=${vu ? 'text' : 'password'} id=${id} required autocomplete=${neuf ? 'new-password' : 'current-password'} value=${v} onInput=${(e) => set(e.target.value)} aria-describedby=${neuf ? id + '-a' : null}/><button type="button" aria-label=${vu ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} aria-pressed=${vu} onClick=${() => setVu(!vu)}><${Icon} n=${vu ? 'eye-off' : 'eye'}/></button></div>${neuf && html`<small id=${id + '-a'}>8 caractères au minimum. Une phrase courte se retient mieux qu'un code.</small>`}</div>`;
  }
  const Mail = ({ v, set, id = 'c-mail', label = 'Adresse e-mail' }) => html`<div class="fld"><label for=${id}>${label}</label><input type="email" id=${id} required autocomplete="email" inputmode="email" autocapitalize="none" spellcheck=${false} value=${v} onInput=${(e) => set(e.target.value)}/></div>`;
  const go = (f) => (e) => { e.preventDefault(); f(); };

  const Code = ({ v, set, id, label, aide, requis }) => html`<div class="fld"><label for=${id}>${label}</label><input type="text" id=${id} required=${requis} autocomplete="off" autocapitalize="characters" spellcheck=${false} value=${v} onInput=${(e) => set(e.target.value)} aria-describedby=${aide ? id + '-a' : null}/>${aide && html`<small id=${id + '-a'}>${aide}</small>`}</div>`;
  const copier = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch (x) { toast('Copie impossible : sélectionne le texte à la main.'); } };

  // ---------- Connexion, inscription, mot de passe oublié ----------
  function Connexion() {
    const [mode, setMode] = useState('entrer'), [m, setM] = useState(''), [p, setP] = useState(''), [c, setC] = useState(''), [e, lancer, setE] = useEnvoi();
    const vers = (x) => { setMode(x); setE({}); setC(''); };
    if (mode === 'oubli') return html`<${Porte}><h2>Mot de passe oublié</h2><form onSubmit=${go(() => lancer(() => C().oubli(m, c, p)))}><p class="sub">Il te faut le code de secours, donné à la création de ton compte.</p><${Mail} v=${m} set=${setM}/><${Code} id="c-secours" label="Code de secours" v=${c} set=${setC} requis=${true} aide="16 lettres et chiffres. Les tirets et les minuscules passent aussi."/><${Mdp} v=${p} set=${setP} neuf=${true} label="Nouveau mot de passe" key="oubli"/><${Err} t=${e.err}/><${Btn} t=${e.occupe ? 'Un instant…' : 'Changer mon mot de passe'} k="pri" type="submit" disabled=${e.occupe}/><${Btn} t="Retour" k="gh" on=${() => vers('entrer')}/></form><//>`;
    const neuf = mode === 'creer';
    return html`<${Porte}>${L.APPLE && !L.INSTALLEE && html`<div class="pnote" id="ios"><p><b>Installe d'abord l'application</b></p><ol><li>Dans Safari, touche <b>Partager</b> (parfois rangé derrière les trois points).</li><li>Descends et choisis <b>« Sur l'écran d'accueil »</b>, puis Ajouter.</li><li>Ouvre-la avec sa nouvelle icône et connecte-toi là-bas.</li></ol></div>`}<${L.Seg} label="Accès" v=${mode} set=${vers} opts=${[['entrer', 'Se connecter'], ['creer', 'Créer un compte']]}/>
      <form onSubmit=${go(() => lancer(() => (neuf ? C().creer(m, p, c) : C().connecter(m, p))))}><${Mail} v=${m} set=${setM}/><${Mdp} v=${p} set=${setP} neuf=${neuf} key=${mode}/>${neuf && html`<${Code} id="c-code" label="Code d'invitation" v=${c} set=${setC} aide="Seulement si quelqu'un t'a invité. Laisse vide pour le tout premier compte."/>`}<${Err} t=${e.err}/>
        <${Btn} t=${e.occupe ? 'Un instant…' : neuf ? 'Créer mon compte' : 'Me connecter'} k="pri" type="submit" disabled=${e.occupe}/>${!neuf && html`<${Btn} t="Mot de passe oublié ?" k="gh" on=${() => vers('oubli')}/>`}</form>
      <p class="pfin"><${Btn} i="eye" t="Voir avec des exemples" k="gh" on=${L.enterDemo}/></p><//>`;
  }
  const phraseSecours = (c) => `Life planner, code de secours pour ${S.compte.email} : ${C().tirets(c)}`;
  // Montré une seule fois, juste après l'inscription ou un changement de mot de passe oublié.
  function Secours() {
    const [ok, setOk] = useState(false), c = S.secours.code;
    return html`<${Porte}><h2>Note ton code de secours</h2><p class="sub">Si tu oublies ton mot de passe, c'est le seul moyen de retrouver ton compte. Il ne sera plus affiché.</p>
      <p class="code" id="secours">${C().tirets(c)}</p><p class="acts l"><${Btn} i="copy" t="Copier" on=${() => copier(phraseSecours(c), 'Code copié. Colle-le dans un endroit sûr.')}/></p>
      <${Check} opt=${1} on=${ok} t="Je l'ai noté dans un endroit sûr" set=${setOk}/><${Btn} t="Entrer dans mon life planner" k="pri" disabled=${!ok} on=${() => C().secoursNote()}/><//>`;
  }

  // ---------- Réglages : vivre à deux ----------
  function Duo() {
    const [m, setM] = useState(''), [c, setC] = useState(''), [e, lancer, setE] = useEnvoi(), [sur, setSur] = useState(false);
    const hote = S.duo === S.uid, gens = Object.keys(S.members);
    let corps;
    if (S.demo) corps = html`<p class="sub">Les invitations sont désactivées dans le mode exemple.</p>`;
    else if (gens.length > 1) corps = html`<p class="meta">${gens.map((u) => html`<${L.Tag} i="user" t=${L.nameOf(u)} key=${u}/>`)}</p>${sur ? html`<div class="pnote"><p>${hote ? "Cette personne n'aura plus accès à l'espace à deux. Tout son contenu reste chez toi." : "Tu n'auras plus accès à cet espace à deux : son contenu reste chez l'autre personne. Ton espace privé ne change pas."}</p><${Err} t=${e.err}/><p class="acts l"><${Btn} t="Oui, séparer" k="bad" disabled=${e.occupe} on=${() => lancer(() => C().separer(), () => setSur(false))}/><${Btn} t="Annuler" k="gh" on=${() => setSur(false)}/></p></div>` : html`<p><${Btn} t=${hote ? "Retirer l'autre personne" : 'Quitter ce duo'} k="gh bad" on=${() => setSur(true)}/></p>`}`;
    else if (S.invite) corps = html`<p class="meta"><${L.Tag} i="mail" t="Invitation en attente"/></p><p class="sub">Envoie ce message à la personne que tu invites. Le code crée son compte et vous relie en une fois.</p>
      <${Mail} id="inv-mail" label="Son adresse e-mail (facultatif)" v=${m} set=${setM}/><textarea readOnly rows="11" aria-label="Message d'invitation" id="inv-txt" value=${C().texteInvitation()}/><${Err} t=${e.err}/>
      <p class="acts l">${navigator.share && !L.PC && html`<${Btn} i="share" t="Partager" k="pri" on=${() => C().partager()}/>`}<${Btn} i="mail" t="Envoyer avec Gmail" k=${navigator.share && !L.PC ? '' : 'pri'} on=${() => C().parGmail(m.trim())}/><${Btn} i="mail" t="Autre messagerie" on=${() => C().parMessagerie(m.trim())}/><${Btn} i="copy" t="Copier le message" on=${() => copier(C().texteInvitation(), 'Message copié. Colle-le dans un SMS ou un e-mail.')}/><${Btn} t="Annuler l'invitation" k="gh bad" disabled=${e.occupe} on=${() => lancer(() => C().annuler())}/></p>`;
    else corps = html`<p class="acts l"><${Btn} i="user-plus" t=${e.occupe ? 'Un instant…' : 'Inviter quelqu’un'} k="pri" disabled=${e.occupe} on=${() => lancer(() => C().inviter())}/>${!sur && html`<${Btn} t="J'ai reçu un code" k="gh" on=${() => { setSur(true); setE({}); }}/>`}</p>
      ${sur && html`<form class="pnote" onSubmit=${go(() => lancer(() => C().rejoindre(c), () => { setSur(false); setC(''); }))}><${Code} id="d-code" label="Code d'invitation reçu" v=${c} set=${setC} requis=${true} aide="Ce que tu as déjà noté dans ton propre espace « À deux » sera mis de côté, et réapparaîtra si tu quittes ce duo."/><p class="acts l"><${Btn} i="heart-handshake" t="Rejoindre" type="submit" disabled=${e.occupe}/><${Btn} t="Annuler" k="gh" on=${() => { setSur(false); setE({}); }}/></p></form>`}<${Err} t=${e.err}/>`;
    return html`<${Card} t="Vivre à deux" sub="Un compte chacun, un espace commun"><ul class="pl big"><li><b>Moi</b> : chacun a le sien. L'application ne le montre jamais à l'autre.</li><li><b>À deux</b> : tâches, routines, budget, menus, voyages, maison. Les changements de l'autre arrivent en quelques secondes.</li></ul>${corps}<//>`;
  }
  // ---------- Réglages : mon compte ----------
  function Compte() {
    const [vue, setVue] = useState(''), [p, setP] = useState(''), [n, setN] = useState(''), [code, setCode] = useState(''), [e, lancer, setE] = useEnvoi(), fic = useRef(), partage = S.duo === S.uid && Object.keys(S.members).length > 1;
    if (S.demo || !S.compte) return null;
    const ouvrir = (x) => { setVue(x); setE({}); setP(''); setN(''); setCode(''); };
    const lire = async (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; if (f.size > 2e7) return setE({ err: 'Fichier trop lourd pour une sauvegarde.' }); lancer(async () => L.importer(await f.text()), () => toast('Sauvegarde reprise.')); };
    const pied = (t, k) => html`<${Err} t=${e.err}/><p class="acts l"><${Btn} t=${e.occupe ? 'Un instant…' : t} k=${k} type="submit" disabled=${e.occupe}/><${Btn} t="Annuler" k="gh" on=${() => ouvrir('')}/></p>`;
    return html`<${Card} t="Mon compte" sub=${S.compte.email}>
      <p class="acts l"><${Btn} i="log-out" t="Me déconnecter" disabled=${e.occupe} on=${() => lancer(() => C().sortir())}/><${Btn} i="key-round" t="Changer de mot de passe" on=${() => ouvrir('mdp')}/><${Btn} i="lock" t="Nouveau code de secours" on=${() => ouvrir('secours')}/><${Btn} i="upload" t="Reprendre une sauvegarde" disabled=${e.occupe} on=${() => fic.current.click()}/><input type="file" accept=".json,application/json" hidden ref=${fic} id="imp" onChange=${lire}/></p>
      ${!vue && html`<${Err} t=${e.err}/><p><${Btn} t="Supprimer mon compte" k="gh bad" on=${() => ouvrir('sup')}/></p>`}
      ${vue === 'mdp' && html`<form class="pnote" onSubmit=${go(() => lancer(() => C().changerMdp(p, n), () => { ouvrir(''); toast('Mot de passe changé.'); }))}><${Mdp} id="mdp-a" label="Mot de passe actuel" v=${p} set=${setP}/><${Mdp} id="mdp-n" label="Nouveau mot de passe" v=${n} set=${setN} neuf=${true}/>${pied('Changer', 'pri')}</form>`}
      ${vue === 'secours' && (code ? html`<div class="pnote"><p>L'ancien code ne marche plus. Note celui-ci : il ne sera plus affiché.</p><p class="code">${C().tirets(code)}</p><p class="acts l"><${Btn} i="copy" t="Copier" k="pri" on=${() => copier(phraseSecours(code), 'Code copié. Colle-le dans un endroit sûr.')}/><${Btn} t="C'est noté" on=${() => ouvrir('')}/></p></div>` : html`<form class="pnote" onSubmit=${go(() => lancer(async () => { const r = await C().nouveauSecours(p); if (r.code) setCode(r.code); return r.err || ''; }))}><p>Il remplace l'ancien, et sert à choisir un nouveau mot de passe si tu l'oublies.</p><${Mdp} id="mdp-s" label="Ton mot de passe, pour confirmer" v=${p} set=${setP}/>${pied('Créer un nouveau code', 'pri')}</form>`)}
      ${vue === 'sup' && html`<form class="pnote" onSubmit=${go(() => lancer(() => C().supprimer(p)))}><p><b>Tout ton espace privé sera effacé, sans retour possible.</b> ${partage ? "L'espace à deux est rattaché à ton compte : il sera effacé aussi pour l'autre personne." : ''} Télécharge d'abord une copie si tu veux garder quelque chose.</p><${Mdp} id="sup-mdp" label="Ton mot de passe, pour confirmer" v=${p} set=${setP}/>${pied('Supprimer définitivement', 'bad')}</form>`}<//>`;
  }
  Object.assign(L, { Connexion, Secours, Duo, Compte, useEnvoi, Err });
})();
