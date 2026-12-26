// Comptes : inscription, connexion, code de secours, invitation et vie du duo. Aucun affichage ici.
window.LP = window.LP || {};
(function () {
  const L = LP, { S, bump, toast } = L;
  let sb;
  L.PC = '__TAURI_INTERNALS__' in window; // vrai dans le programme installé, faux dans un navigateur
  L.APPLE = !L.PC && (/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); // un iPad se présente comme un Mac
  L.INSTALLEE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; // ouverte par son icône, sur l'écran d'accueil

  const RESEAU = 'Pas de réseau. Vérifie ta connexion.';
  const ERR = {
    mail: 'Cette adresse e-mail n’est pas valide.', existe: 'Un compte existe déjà avec cette adresse. Connecte-toi.', court: 'Mot de passe trop court : 8 caractères au minimum.',
    code: 'Cette application est privée : il faut un code d’invitation valide. Vérifie-le, ou demandes-en un nouveau.', trop: 'Trop d’essais. Attends une heure avant de recommencer.',
    secours: 'Adresse ou code de secours incorrect. Après plusieurs erreurs, il faut attendre une heure.', session: 'Par sécurité, reconnecte-toi puis recommence.',
    soi: 'C’est ton propre code : donne-le à la personne que tu invites.', duo: 'Tu partages déjà un espace à deux. Quitte-le avant d’en rejoindre un autre.',
    invalid_credentials: 'Adresse ou mot de passe incorrect.', email_not_confirmed: 'Ce compte n’est pas ouvert. Crée-le depuis l’application.', user_banned: 'Ce compte est désactivé.', validation_failed: 'Cette adresse e-mail n’est pas valide.',
    over_request_rate_limit: 'Trop d’essais. Attends quelques minutes avant de recommencer.', same_password: 'C’est déjà ton mot de passe actuel.', weak_password: 'Mot de passe trop court : 8 caractères au minimum.',
  };
  const dire = (e) => (e?.reseau || e?.name === 'AuthRetryableFetchError' || e instanceof TypeError ? RESEAU : ERR[e?.code] || (/invalid login/i.test(e?.message) ? ERR.invalid_credentials : 'Quelque chose a coincé. Réessaie dans un instant.'));
  // Exécute une action et renvoie '' si tout va bien, sinon le message à afficher.
  const essai = (f) => async (...a) => { try { return (await f(...a)) || ''; } catch (e) { return dire(e); } };
  const mail = (m) => m.trim().toLowerCase();
  const enLigne = () => L.CONFIG.site || (L.PC ? '' : location.origin + location.pathname);

  // Session fermée par le serveur ou trop vieille : on redemande le mot de passe, sans rien effacer.
  function sessionPerdue() { if (!S.uid || S.sortie) return; S.uid = null; S.phase = 'anonyme'; toast('Ta session a expiré. Reconnecte-toi : tes changements en attente sont gardés.'); }

  // --- Appels au serveur. « reseau » : à réessayer plus tard. « refus » : contenu refusé, inutile d'insister.
  L.rpc = async (nom, args) => {
    const s = await sb.auth.getSession(); if (!s.data.session) { if (s.error?.name !== 'AuthRetryableFetchError') sessionPerdue(); throw { reseau: true }; }
    const r = await sb.rpc(nom, args); if (!r.error) return r.data;
    throw { code: r.error.code, message: r.error.message, refus: /^2[23]/.test(r.error.code || ''), reseau: !r.status || r.status >= 500 || r.status === 401 };
  };
  async function serveur(corps, jeton) {
    let r; try { r = await fetch(L.CONFIG.url + '/functions/v1/compte', { method: 'POST', headers: { apikey: L.CONFIG.cle, 'Content-Type': 'application/json', ...(jeton ? { Authorization: 'Bearer ' + jeton } : {}) }, body: JSON.stringify(corps) }); } catch (e) { throw { reseau: true }; }
    const d = await r.json().catch(() => null); if (!d || d.err) throw { code: d?.err }; return d;
  }

  async function demarrer() {
    if (window.LP_ESSAI) Object.assign(L.CONFIG, window.LP_ESSAI); // copie d'essai de la base, pour les tests
    if (!L.CONFIG?.url || !L.CONFIG.cle) { S.phase = 'config'; return bump(); }
    // Lu avant tout appel : sans réseau, on ouvre quand même la copie de l'appareil.
    let garde = null; try { garde = JSON.parse(localStorage.getItem('lp-session'))?.user; } catch (e) { /* session illisible : on la redemande */ }
    sb = window.supabase.createClient(L.CONFIG.url, L.CONFIG.cle, { auth: { storageKey: 'lp-session', detectSessionInUrl: false } });
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') sessionPerdue(); });
    if (garde?.id) return entrer(garde);
    S.phase = 'anonyme'; bump();
  }
  // Un nouveau code de secours s'affiche avant d'entrer : c'est la seule fois où on le voit.
  function entrer(u, secours) { S.compte = { email: u.email }; if (secours) { S.secours = { code: secours, uid: u.id }; S.phase = 'secours'; return bump(); } return L.ouvrir(u.id); }
  const secoursNote = () => { const { uid } = S.secours; S.secours = null; L.ouvrir(uid); };
  async function badge(m, mdp) { const r = await sb.auth.signInWithPassword({ email: mail(m), password: mdp }); if (r.error) throw r.error; return r.data; }

  const connecter = essai(async (m, mdp) => { entrer((await badge(m, mdp)).user); });
  const creer = essai(async (m, mdp, code) => { if (mdp.length < 8) return ERR.court; const r = await serveur({ action: 'creer', email: mail(m), mdp, code }); entrer((await badge(m, mdp)).user, r.secours); });
  const oubli = essai(async (m, code, mdp) => { if (mdp.length < 8) return ERR.court; const r = await serveur({ action: 'secours', email: mail(m), code, mdp }); entrer((await badge(m, mdp)).user, r.secours); });
  const changerMdp = essai(async (ancien, neuf) => { if (neuf.length < 8) return ERR.court; await badge(S.compte.email, ancien); const r = await sb.auth.updateUser({ password: neuf }); if (r.error) throw r.error; });
  const nouveauSecours = async (mdp) => { try { await badge(S.compte.email, mdp); return { code: await L.rpc('nouveau_secours') }; } catch (e) { return { err: dire(e) }; } };

  // --- Duo
  const tirets = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
  function texteInvitation() {
    const pas = [enLigne() ? `Ouvre ${enLigne()} (sur iPhone ou iPad\u00a0: dans Safari, puis Partager, «\u00a0Sur l’écran d’accueil\u00a0», et ouvre l’icône créée).` : 'Installe le life planner sur ton PC avec le fichier que je t’envoie à part.', 'Choisis «\u00a0Créer un compte\u00a0», avec ton adresse e-mail et un mot de passe à toi.', `Dans «\u00a0Code d’invitation\u00a0», colle\u00a0: ${tirets(S.invite.code)}`];
    return `Je t’invite à partager mon life planner\u00a0: nos tâches, nos repas, notre budget, nos voyages.\n\n${pas.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nLe code sert une seule fois, jusqu’au ${new Date(S.invite.expire).toLocaleDateString('fr-FR')}.`;
  }
  // Feuille de partage du téléphone : Messages, WhatsApp, Mail…
  const partager = () => navigator.share({ text: texteInvitation() }).catch((e) => { if (e.name !== 'AbortError') toast('Partage impossible : copie plutôt le message.'); });
  // Le programme confie les liens à Windows ; un navigateur ouvre un onglet.
  const dehors = (url) => { if (L.PC) window.__TAURI_INTERNALS__.invoke('plugin:opener|open_url', { url }).catch(() => toast('Impossible d’ouvrir : copie plutôt le message.')); else window.open(url, '_blank', 'noopener'); };
  const parGmail = (m) => dehors(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m || '')}&su=${encodeURIComponent('On partage un life planner ?')}&body=${encodeURIComponent(texteInvitation())}`);
  const parMessagerie = (m) => dehors(`mailto:${encodeURIComponent(m || '')}?subject=${encodeURIComponent('On partage un life planner ?')}&body=${encodeURIComponent(texteInvitation().replace(/\n/g, '\r\n'))}`);
  const inviter = essai(async () => { S.invite = await L.rpc('inviter'); bump(); L.cycle(); }); // la synchro passe au rythme rapide
  const annuler = essai(async () => { await L.rpc('annuler_invitation'); S.invite = null; bump(); });
  // Ce qui attend sur l'appareil part d'abord : sinon il se perdrait en changeant de duo.
  const rejoindre = essai(async (code) => { if (!(await L.toutEnvoyer())) return RESEAU; const r = await L.rpc('rejoindre', { code }); if (r) return ERR[r]; await L.cycle(); await L.cycle(); toast('C’est fait : vous partagez l’espace « À deux ».'); });
  const separer = essai(async () => { if (!(await L.toutEnvoyer())) return RESEAU; S.jePars = true; await L.rpc('separer'); await L.cycle(); await L.cycle(); });

  // --- Sortie : la copie de l'appareil est effacée, rien ne reste sur un ordinateur partagé.
  async function vider(serveur) { await L.rappels.oublier(serveur); await L.oublierAppareil(); await sb.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem('lp-session'); location.hash = ''; location.reload(); }
  const sortir = essai(async () => { if (!(await L.toutEnvoyer())) return 'Des changements ne sont pas encore enregistrés en ligne. Retrouve du réseau avant de te déconnecter.'; S.sortie = true; await vider(true); });
  const supprimer = essai(async (mdp) => { const b = await badge(S.compte.email, mdp); S.sortie = true; try { await serveur({ action: 'supprimer' }, b.session.access_token); } catch (e) { S.sortie = false; throw e; } await vider(); });
  // Le compte n'existe plus côté serveur (supprimé depuis un autre appareil).
  function fermeParServeur() { S.sortie = true; vider(); }

  L.compte = { dire, demarrer, connecter, creer, oubli, secoursNote, changerMdp, nouveauSecours, inviter, annuler, rejoindre, separer, sortir, supprimer, fermeParServeur, texteInvitation, parGmail, parMessagerie, partager, enLigne, tirets };
})();
