/* Fabriqué par outils/anglais.js à partir de src/nuage.js : ne pas modifier ici. */
/* La sauvegarde en ligne avec un compte Google, ou un courriel et un mot de passe (Firebase). Chaque compte n'a accès qu'à sa partie.
   La configuration d'une application web Firebase est publique : ce sont les règles de la base qui protègent. */
const Nuage = (() => {
  const CONFIG = {
    apiKey: 'AIzaSyAvGMl-M6jfplL_XFphYWLFarC9zJpfWCg',
    authDomain: 'warroom-e7fdf.firebaseapp.com',
    projectId: 'warroom-e7fdf',
    storageBucket: 'warroom-e7fdf.firebasestorage.app',
    messagingSenderId: '617878388810',
    appId: '1:617878388810:web:fa54331bf809c50bcfa6b3',
  };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', MORCEAU = 900000; // un document est limité à 1 Mo
  let auth = null, outils = null, ligues = null, fichiers = null;
  const actif = () => !!CONFIG && typeof window !== 'undefined' && !window.claude && /^https?:/.test(location.protocol);

  /* Même forme que la base de l'artefact : doc(chemin).get() et .set(). Une grosse partie est découpée.
     `lot` écrit tous les morceaux d'un coup, ou aucun : l'application fermée en plein envoi ne doit pas abîmer la copie en ligne. */
  function base(lire, ecrire, lot = async l => { for (const [c, x] of l) await ecrire(c, x); }) {
    // Un autre appareil peut écrire pendant la lecture : on reprend du début avant de conclure que la copie est abîmée
    async function rassembler(chemin, d) {
      for (let essai = 0; d?.n && essai < 3; essai++) {
        const l = await Promise.all(Array.from({ length: d.n }, (_, i) => lire(`${chemin}_${i}`)));
        if (l.every(m => m && m.ts === d.ts)) return { ts: d.ts, v: d.v, gz: l.map(m => m.gz).join('') };
        d = await lire(chemin);
      }
      if (d && !d.n) return d;
      throw Object.assign(new Error('incomplete save'), { code: 'incomplete' });
    }
    return { doc: chemin => ({
      async get() {
        const d = await lire(chemin);
        if (d?.n) { const x = await rassembler(chemin, d); return { exists: true, data: () => x }; }
        return { exists: !!d, data: () => d };
      },
      async set(x) {
        if (!x.gz || x.gz.length <= MORCEAU) return ecrire(chemin, x);
        const n = Math.ceil(x.gz.length / MORCEAU);
        // Les morceaux d'abord, la fiche qui les annonce ensuite
        await lot([...Array.from({ length: n }, (_, i) => [`${chemin}_${i}`, { ts: x.ts, gz: x.gz.slice(i * MORCEAU, (i + 1) * MORCEAU) }]), [chemin, { ts: x.ts, v: x.v, n }]]);
      }
    }) };
  }

  /* La ligue à plusieurs : ligues/{code} (membres, clubs, « Prêt », numéro de version) et la partie
     dans ligues/{code}/etat. `F` est le module Firestore, `fs` la base, `uid` le compte. */
  function salon(F, fs, uid) {
    const fiche = code => F.doc(fs, `ligues/${code}`), part = (code, i) => F.doc(fs, `ligues/${code}/etat/main${i === undefined ? '' : '_' + i}`);
    const lire = async ref => { const s = await F.getDoc(ref); return s.exists() ? s.data() : null; };
    return {
      uid,
      lire: code => lire(fiche(code)),
      creer: (code, x) => F.setDoc(fiche(code), x),
      changer: (code, champs) => F.updateDoc(fiche(code), champs),
      ecouter: (code, cb) => F.onSnapshot(fiche(code), s => { if (s.exists()) cb(s.data()); }, () => { }),
      // La partie telle qu'elle est en ligne, ou null si elle change pendant la lecture
      async etat(code) {
        const d = await lire(part(code)); if (!d) return null;
        if (!d.n) return d;
        let gz = ''; for (let i = 0; i < d.n; i++) { const m = await lire(part(code, i)); if (!m || m.rev !== d.rev) return null; gz += m.gz; }
        return { rev: d.rev, gz };
      },
      // N'écrit que si personne n'a écrit depuis la version `rev` ; retourne la nouvelle version, ou null
      ecrire: (code, rev, paquet, champs = {}) => F.runTransaction(fs, async t => {
        const s = await t.get(fiche(code)); if (!s.exists() || (s.data().rev || 0) !== rev) return null;
        const neuf = rev + 1;
        if (paquet.gz && paquet.gz.length > MORCEAU) {
          const n = Math.ceil(paquet.gz.length / MORCEAU);
          for (let i = 0; i < n; i++) t.set(part(code, i), { rev: neuf, gz: paquet.gz.slice(i * MORCEAU, (i + 1) * MORCEAU) });
          t.set(part(code), { rev: neuf, n });
        } else t.set(part(code), { rev: neuf, ...paquet });
        t.update(fiche(code), { ...champs, rev: neuf });
        return neuf;
      })
    };
  }

  /* Charge Firebase et avertit à chaque connexion ou déconnexion : quand(compte, base). */
  async function demarrer(quand) {
    if (!actif()) return;
    const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${SDK}firebase-${m}.js`)));
    const app = A.initializeApp(CONFIG), fs = F.getFirestore(app);
    auth = U.getAuth(app); outils = U; fichiers = { F, fs };
    U.onAuthStateChanged(auth, u => {
      ligues = u ? salon(F, fs, u.uid) : null;
      if (!u) return quand(null, null);
      const ref = chemin => F.doc(fs, `parties/${u.uid}/${chemin}`);
      quand({ nom: u.displayName || 'DG', courriel: u.email, mdp: parCourriel(u), verifie: u.emailVerified }, base(async c => { const s = await F.getDoc(ref(c)); return s.exists() ? s.data() : null; }, (c, x) => F.setDoc(ref(c), x), l => { const b = F.writeBatch(fs); for (const [c, x] of l) b.set(ref(c), x); return b.commit(); }));
    });
  }
  // Firebase refuse d'effacer un compte si la connexion date de plus de cinq minutes : on le sait avant de toucher à quoi que ce soit
  const connexionRecente = (u, maintenant = Date.now()) => maintenant - Date.parse(u?.metadata?.lastSignInTime || 0) < 4 * 60 * 1000;
  // Efface la partie solo gardée en ligne, puis le compte du jeu. Rend false, sans rien effacer, s'il faut se reconnecter d'abord
  async function effacer() {
    if (!connexionRecente(auth.currentUser)) { await outils.signOut(auth); return false; }
    const u = auth.currentUser, ref = c => fichiers.F.doc(fichiers.fs, `parties/${u.uid}/${c}`);
    const tous = await fichiers.F.getDocs(fichiers.F.collection(fichiers.fs, `parties/${u.uid}/saves`));
    for (const d of tous.docs) await fichiers.F.deleteDoc(ref(`saves/${d.id}`));
    try { await outils.deleteUser(u); return true; } catch { await outils.signOut(auth); return false; }
  }
  // Le mot de passe va directement à Firebase : le jeu ne le garde nulle part
  const parCourriel = u => (u.providerData || []).some(p => p.providerId === 'password');
  // Firebase arrive après la page : sans réseau, ou trop tôt, on le dit au lieu de planter
  const pret = () => { if (!outils || !auth) throw Object.assign(Error('Firebase is not loaded'), { code: 'auth/network-request-failed' }); };
  const entrer = async (c, m) => { pret(); return outils.signInWithEmailAndPassword(auth, c.trim(), m); };
  const creer = async (c, m, langue) => { pret(); auth.languageCode = langue; const r = await outils.createUserWithEmailAndPassword(auth, c.trim(), m); await outils.sendEmailVerification(r.user).catch(() => { }); return r; };
  const oublier = async (c, langue) => { pret(); auth.languageCode = langue; return outils.sendPasswordResetEmail(auth, c.trim()); };
  const confirmer = async langue => { const u = auth.currentUser; await u.reload(); if (u.emailVerified) return true; auth.languageCode = langue; await outils.sendEmailVerification(u); return false; };
  // Ce qui a accroché, en une clé simple ; on ne dit jamais si un courriel a un compte quand la connexion échoue
  const ERREURS = { 'email-already-in-use': 'pris', 'invalid-email': 'courriel', 'missing-email': 'courriel', 'weak-password': 'court', 'missing-password': 'court', 'password-does-not-meet-requirements': 'court', 'too-many-requests': 'trop', 'network-request-failed': 'reseau', 'invalid-credential': 'faux', 'invalid-login-credentials': 'faux', 'wrong-password': 'faux', 'user-not-found': 'faux' };
  const motif = e => ERREURS[String(e?.code || '').replace('auth/', '')] || 'autre';
  const connecter = async () => { pret(); return outils.signInWithPopup(auth, new outils.GoogleAuthProvider()); };
  const deconnecter = () => outils.signOut(auth);

  /* Que faire entre la partie de cet appareil et celle en ligne ? `vu` : la dernière version
     que cet appareil a envoyée ou reçue. Si les deux ont avancé depuis, c'est au joueur de choisir. */
  function decider(ici, enLigne, vu) {
    if (!enLigne || ici === enLigne) return ici && !enLigne ? 'envoyer' : 'rien';
    if (!ici) return 'charger';
    if (vu && enLigne !== vu && ici !== vu) return 'choisir';
    return enLigne > ici ? 'charger' : 'envoyer';
  }

  return { actif, base, demarrer, connecter, entrer, creer, oublier, confirmer, motif, deconnecter, effacer, connexionRecente, decider, salon, ligues: () => ligues, MORCEAU };
})();
if (typeof module !== 'undefined') module.exports = Nuage;
