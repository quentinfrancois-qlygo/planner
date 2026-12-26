// Rappels : accord de cet appareil, heures des routines et habitudes, bilan du soir.
// Ici on ne fait que régler. C'est la base en ligne qui envoie, à l'heure dite, même application fermée.
window.LP = window.LP || {};
(function () {
  const L = LP, { html, S, bump, toast, list, patch, prefs, setPrefs, openForm, iso, Btn, Card, Head, Check, Tag, Empty } = L;
  const { useEffect } = window.preactHooks;
  const APPAREIL = /iPhone/.test(navigator.userAgent) ? 'iPhone' : L.APPLE ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : 'Ordinateur', CET = { iPhone: 'cet iPhone', iPad: 'cet iPad' }[APPAREIL] || 'cet appareil';
  const possible = () => !L.PC && !window.LP_SANS_SW && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const fuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return 'Europe/Paris'; } };
  const delai = (p, ms) => Promise.race([p, new Promise((_, non) => { setTimeout(() => non({ reseau: true }), ms); })]);
  // Marque laissée sur l'appareil, « compte|inscription » : ce compte a voulu des rappels ici. Sert à voir s'ils se sont arrêtés tout seuls.
  const marque = { lire: () => { try { return localStorage.getItem('lp-rappels'); } catch (e) { return null; } }, poser: (v) => { try { if (v) localStorage.setItem('lp-rappels', v); else localStorage.removeItem('lp-rappels'); } catch (e) { /* sans gravité */ } } };
  const porte = () => delai(navigator.serviceWorker.ready, 8000);
  const abonnement = async () => (possible() ? (await porte()).pushManager.getSubscription() : null);
  const octets = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const memeCle = (ab, cle) => { const k = ab.options?.applicationServerKey; return !k || String(new Uint8Array(k)) === String(octets(cle)); };

  const REFUS = { compte: 'Ton compte n’est pas ouvert. Reconnecte-toi.', adresse: 'Le service de notification de cet appareil n’est pas reconnu.', trop: 'Trop d’essais. Attends une heure.', appareil: 'Cet appareil n’est plus inscrit. Réactive les rappels.' };
  const essai = (f) => async (...a) => { try { return (await f(...a)) || ''; } catch (e) { return e instanceof DOMException ? `L’appareil a refusé d’activer les notifications (${e.name}). Ferme l’application, rouvre-la et réessaie.` : L.compte.dire(e); } };

  let dernierFuseau = '';
  async function relire() {
    const uid = S.uid; if (!uid) return; const ab = await abonnement().catch(() => null), f = fuseau(), r = await L.rpc('rappels', { ici: ab?.endpoint || null, fuseau: f });
    if (uid !== S.uid) return; dernierFuseau = f; S.rap = r; bump();
  }
  async function inscrire() {
    const p = (await porte()).pushManager; let ab = await p.getSubscription(); if (ab && !memeCle(ab, S.rap.cle)) { await ab.unsubscribe(); ab = null; }
    ab ||= await p.subscribe({ userVisibleOnly: true, applicationServerKey: octets(S.rap.cle) });
    const r = await L.rpc('rappels_activer', { abo: ab.toJSON(), nom: APPAREIL, fuseau: fuseau() }); if (r) return REFUS[r] || REFUS.adresse;
    const [u, vieux] = (marque.lire() || '').split('|'); await relire(); if (!S.rap.ici) return REFUS.appareil; marque.poser(`${S.uid}|${S.rap.ici.id}`);
    if (u === S.uid && vieux && vieux !== S.rap.ici.id) { await L.rpc('rappels_arreter', { quel: vieux }); await relire(); } // l'ancienne inscription de ce même appareil ne sert plus
  }
  const activer = essai(async () => {
    if (!S.rap?.cle) return 'Le serveur ne répond pas encore. Réessaie dans un instant.';
    // Safari exige que la question parte directement du toucher : rien ne doit attendre avant cette ligne.
    if ((await Notification.requestPermission()) !== 'granted') { bump(); return Notification.permission === 'denied' ? '' : 'Tu n’as pas donné ton accord : rien n’a changé.'; }
    return inscrire();
  });
  const arreter = essai(async (id) => { if (id === S.rap?.ici?.id) { await (await abonnement().catch(() => null))?.unsubscribe(); marque.poser(null); } await L.rpc('rappels_arreter', { quel: id }); await relire(); });
  const discret = essai(async (oui) => { S.rap.ici.discret = oui; bump(); await L.rpc('rappels_discret', { quel: S.rap.ici.id, oui }); });
  const envoyerEssai = essai(async () => { const r = await L.rpc('rappels_essai', { quel: S.rap.ici.id }); if (r) return REFUS[r]; toast('Essai demandé : il arrive dans quelques secondes.'); setTimeout(() => relire().catch(() => {}), 6000); });
  // À l'ouverture : l'appareil est-il toujours inscrit ? Sinon, on le réinscrit sans rien demander.
  async function ouverture() {
    await relire(); if (!S.rap || S.rap.ici || !possible() || marque.lire()?.split('|')[0] !== S.uid) return;
    if (Notification.permission !== 'granted' || await essai(inscrire)()) { marque.poser(null); toast('Les rappels se sont arrêtés sur cet appareil. Réactive-les dans la page Rappels.'); }
  }
  // Déconnexion : cet appareil ne doit plus sonner pour ce compte.
  async function oublier(serveur) { marque.poser(null); try { await delai((async () => { if (serveur && S.rap?.ici) await L.rpc('rappels_arreter', { quel: S.rap.ici.id }); await (await abonnement())?.unsubscribe(); })(), 4000); } catch (e) { /* le serveur l'oubliera au premier envoi refusé */ } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.rap?.ici && fuseau() !== dernierFuseau) relire().catch(() => {}); }); // voyage : l'heure des rappels suit celle du téléphone
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.aller) location.hash = e.data.aller; }); // notification touchée, application déjà ouverte

  // ---------- Page ----------
  const heure = (t) => { const [h, m] = t.split(':'); return `${+h}\u00a0h${m === '00' ? '' : '\u00a0' + m}`; };
  const texte = (x) => (x.rem ? `rappel à ${heure(x.rem)}` : '');
  const quandR = (r) => (r.freq === 'semaine' ? `chaque ${L.DAYS[(+r.remJs || 7) - 1]}` : r.freq === 'mois' ? `chaque mois, le ${+r.remJm || 1}` : L.freqTxt(r));
  const Ligne = ({ x, kind, sub }) => html`<li class="rap"><button type="button" class="rn" onClick=${() => openForm(kind, x)}>${x.title}<small>${sub}${x._s === 'duo' ? ', à deux' : ''}</small></button><input type="time" id=${'rap-' + x.id} aria-label=${`Heure du rappel, ${x.title}`} value=${x.rem || ''} onChange=${(e) => patch(x._s, kind, x.id, { rem: e.target.value })}/><${Btn} i="x" k="gh" label=${`Retirer le rappel, ${x.title}`} disabled=${!x.rem} on=${() => patch(x._s, kind, x.id, { rem: '' })}/></li>`;

  function Ici() {
    const [e, lancer] = L.useEnvoi(), r = S.rap, autres = (r?.appareils || []).filter((a) => a.id !== r.ici?.id), souci = r?.appareils?.find((a) => a.id === r.ici?.id)?.souci;
    useEffect(() => { if (!S.demo && S.uid) relire().catch(() => {}); }, []);
    let corps;
    if (S.demo) corps = html`<p class="sub">Dans le mode exemple, aucune notification n'est envoyée.</p>`;
    else if (L.PC) corps = html`<p class="sub">Les rappels arrivent sur ton téléphone et ta tablette, pas sur le PC. Ici tu règles les heures ; pour les recevoir, ouvre cette même page sur l'iPhone ou l'iPad.</p>`;
    else if (L.APPLE && !L.INSTALLEE) corps = html`<p class="sub">Ouvre le life planner avec son icône de l'écran d'accueil : depuis Safari, Apple n'autorise pas les notifications.</p>`;
    else if (!possible()) corps = html`<p class="sub">Cet appareil ne sait pas recevoir de notifications. ${L.APPLE ? 'Il faut iOS ou iPadOS 16.4 au minimum : Réglages, Général, Mise à jour logicielle.' : 'Essaie avec une version récente de Chrome, Edge ou Safari.'}</p>`;
    else if (Notification.permission === 'denied') corps = html`<div class="pnote"><p><b>Les notifications sont refusées.</b></p><p>${L.APPLE ? 'Pour changer d’avis : Réglages de l’appareil, Notifications, Life planner, puis « Autoriser les notifications ». Reviens ensuite ici.' : 'Pour changer d’avis : autorise les notifications de ce site dans les réglages du navigateur.'}</p></div>`;
    else if (!r) corps = html`<p class="sub">${S.horsLigne ? 'Il faut du réseau pour activer les rappels.' : 'Un instant…'}</p>`;
    else if (!r.ici) corps = html`<p class="sub">Touche le bouton, puis « Autoriser ». L'application n'a pas besoin de rester ouverte.</p><${L.Err} t=${e.err}/><p class="acts l"><${Btn} i="bell" t=${e.occupe ? 'Un instant…' : `Activer les rappels sur ${CET}`} k="pri" disabled=${e.occupe} on=${() => lancer(activer, () => S.rap?.ici && toast('Rappels activés.'))}/></p>`;
    else corps = html`<p class="meta"><${Tag} i="check" t=${`Activés sur ${CET}`} k="good"/></p>${souci && html`<p class="err" role="alert">Le dernier envoi a été refusé par le service de notification (${souci}). Montre ce message à Claude.</p>`}<${L.Err} t=${e.err}/>
      <p class="acts l"><${Btn} i="bell" t="M'envoyer un essai" disabled=${e.occupe} on=${() => lancer(envoyerEssai)}/><${Btn} t="Arrêter ici" k="gh bad" disabled=${e.occupe} on=${() => lancer(() => arreter(r.ici.id))}/></p>
      <${Check} opt=${1} on=${r.ici.discret} t="Texte discret sur l'écran verrouillé" sub="La notification dit seulement « Tu as un rappel »" set=${(v) => lancer(() => discret(v))}/>`;
    return html`<${Card} t=${L.PC || S.demo ? 'Où ils arrivent' : `Sur ${CET}`}>${corps}${autres.length > 0 && html`<p class="sub">${r.ici ? 'Aussi activés sur :' : 'Activés sur :'}</p><ul class="rows">${autres.map((a) => html`<li class="rap" key=${a.id}><span class="rn">${a.nom || 'Appareil'}<small>depuis le ${new Date(a.depuis).toLocaleDateString('fr-FR')}</small></span><${Btn} t="Arrêter" k="gh sm" label=${`Arrêter les rappels sur ${a.nom}`} disabled=${e.occupe} on=${() => lancer(() => arreter(a.id))}/></li>`)}</ul>`}<//>`;
  }
  function Rappels() {
    const p = prefs().rem, moi = L.me(), t = iso(), regler = (o) => setPrefs({ rem: o }), ordre = { matin: 1, midi: 2, soir: 3 };
    const tous = (k) => ['moi', 'duo'].flatMap((sp) => (sp === 'duo' && !p.duo ? [] : list(sp, k)).filter((x) => !x.off && (sp === 'moi' || !x.who || x.who === moi)).map((x) => ({ ...x, _s: sp })));
    const R = tous('routine').sort((a, b) => (a.freq === 'jour' ? ordre[a.moment] || 2 : a.freq === 'semaine' ? 4 : 5) - (b.freq === 'jour' ? ordre[b.moment] || 2 : b.freq === 'semaine' ? 4 : 5)), H = tous('habit').filter((x) => x._s === 'moi'), T = tous('task').filter((x) => !x.done && x.rem && x.due >= t).sort((a, b) => (a.due + a.rem < b.due + b.rem ? -1 : 1));
    const vide = !p.bilan && ![...R, ...H, ...T].some((x) => x.rem);
    const proposer = () => { R.filter((r) => r.freq === 'jour' && r._s === 'moi').forEach((r) => patch('moi', 'routine', r.id, { rem: { matin: '07:30', soir: '21:00' }[r.moment] || '12:30' })); regler({ bilan: '21:30' }); toast('Heures proposées : change-les comme tu veux.'); };
    return html`<${Head} t="Rappels" sub="Une notification à l'heure choisie, seulement si ce n'est pas déjà coché"/>
      <div class="cols b"><div class="stack"><${Ici}/>
        <${Card} t="Le soir" sub="Un seul message avec ce qui reste. Rien si tout est coché."><ul class="rows"><li class="rap"><span class="rn">Bilan du soir<small>routines, habitudes, défis et tâches du jour</small></span><input type="time" id="rap-bilan" aria-label="Heure du bilan du soir" value=${p.bilan} onChange=${(e) => regler({ bilan: e.target.value })}/><${Btn} i="x" k="gh" label="Retirer le bilan du soir" disabled=${!p.bilan} on=${() => regler({ bilan: '' })}/></li></ul><${Check} opt=${1} on=${p.duo} t="Recevoir aussi ceux de l'espace à deux" sub="L'heure d'un élément partagé vaut pour vous deux ; chacun choisit ici s'il la suit" set=${(duo) => regler({ duo })}/><//>
      </div><div class="stack">
        <${Card} t="Routines et habitudes" sub="Choisis une heure, ou laisse vide. Touche un nom pour écrire le texte de sa notification.">${vide && R.length > 0 && html`<p><${Btn} i="sparkles" t="Proposer des heures" on=${proposer}/></p>`}${R.length + H.length ? html`<ul class="rows">${R.map((r) => html`<${Ligne} x=${r} kind="routine" sub=${quandR(r)} key=${r.id}/>`)}${H.map((h) => html`<${Ligne} x=${h} kind="habit" sub=${`habitude, ${L.freqTxt(h)}`} key=${h.id}/>`)}</ul>` : html`<${Empty} i="repeat" t="Aucune routine ni habitude" s="Crées-en une, puis reviens choisir l'heure." a="Créer une routine" on=${() => openForm('routine')}/>`}<//>
        <${Card} t="Tâches" sub="L'heure se choisit dans la tâche, à côté de sa date" act=${html`<${Btn} i="plus" k="gh" label="Ajouter une tâche avec rappel" on=${() => openForm('task', null, { due: t }, 'moi')}/>`}>${T.length ? html`<ul class="rows">${T.map((x) => html`<${Ligne} x=${x} kind="task" sub=${L.fRel(x.due)} key=${x.id}/>`)}</ul>` : html`<p class="sub">Aucun rappel de tâche à venir.</p>`}<//>
      </div></div>`;
  }
  L.rappels = { ouverture, oublier, texte, heure }; Object.assign(L, { Rappels });
})();
