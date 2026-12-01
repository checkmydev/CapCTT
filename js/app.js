// Démarrage, contexte partagé et routage de Cap CTT.
import { creerStockage } from './stockage.js';
import { aujourdhuiLocal } from './programme.js';
import { esc } from './vue.js';
import * as lancement from './ecrans/lancement.js';
import * as accueil from './ecrans/accueil.js';
import * as seance from './ecrans/seance.js';
import * as comprendre from './ecrans/comprendre.js';
import * as neige from './ecrans/neige.js';
import * as livret from './ecrans/livret.js';
import * as preuves from './ecrans/preuves.js';
import * as reglages from './ecrans/reglages.js';
import { lireEnCours, ecrireEnCours } from './lecteur.js';
import { aPrecharger } from './etat.js';
import { modeInstallation, estInstallee } from './installation.js';
import { normaliserVirage } from './contenu.js';

const ECRANS = { accueil, seance, comprendre, neige, livret, preuves, reglages };

const store = (() => {
  try { return globalThis.localStorage; } catch { return undefined; }
})();
const stockage = creerStockage(store);
const parametres = new URLSearchParams(location.search);

const CLE_INSTALLATION = 'capctt.installationMasquee';

function installationMasquee() {
  try { return Boolean(store?.getItem(CLE_INSTALLATION)); } catch { return false; }
}

const CLE_ROUTINE = 'capctt.routine';

const ctx = {
  // Suivi de la routine du jour (mobilité, respiration, sommeil) : désactivé par défaut.
  routineActive() {
    try { return store?.getItem(CLE_ROUTINE) === '1'; } catch { return false; }
  },
  definirRoutine(active) {
    try {
      if (active) store?.setItem(CLE_ROUTINE, '1');
      else store?.removeItem(CLE_ROUTINE);
    } catch { /* préférence non enregistrée */ }
  },
  invitationInstallation: null,
  modeInstallation: () => modeInstallation({
    standalone: estInstallee(),
    userAgent: navigator.userAgent,
    tactile: navigator.maxTouchPoints > 1,
    invitationDisponible: Boolean(ctx.invitationInstallation),
    masquee: installationMasquee(),
  }),
  masquerInstallation() {
    try { store?.setItem(CLE_INSTALLATION, '1'); } catch { /* préférence non enregistrée */ }
    ctx.invitationInstallation = null;
    rendre();
  },
  store,
  stockage,
  etat: stockage.charger(),
  catalogue: [],
  coeurs: [],
  fiches: [], // fiches « comprendre » (vide si fiches.json est absent)
  virage: null, // schéma du virage (null si virage.json est absent ou inutilisable)
  message: null,
  lectureActive: false,
  audio: document.getElementById('lecteur'),
  aujourdhui: () => parametres.get('jour') || aujourdhuiLocal(),
  maj(etat) {
    ctx.etat = etat;
    if (!stockage.sauver(etat) && stockage.disponible) {
      ctx.message = "Attention : tes données n'ont pas pu être enregistrées (stockage plein ou bloqué).";
      return false;
    }
    return true;
  },
  aller(route) {
    if (location.hash === route) rendre();
    else location.hash = route;
  },
  // Comme aller, mais sans ajouter d'entrée à l'historique.
  remplacer(route) {
    if (location.hash === route) rendre();
    else location.replace(route);
  },
  rendre: () => rendre(),
  // Demande au service worker de précharger les prochaines séances (sans effet s'il est indisponible).
  async precharger() {
    try {
      if (!('serviceWorker' in navigator) || !ctx.etat.dates) return;
      const actif = navigator.serviceWorker.controller
        ?? (await navigator.serviceWorker.getRegistration())?.active;
      if (!actif) return;
      const dispo = new Set(ctx.catalogue.map((s) => s.fichier));
      const fichiers = aPrecharger(ctx.etat, ctx.aujourdhui()).filter((f) => dispo.has(f));
      actif.postMessage({ type: 'precharger', fichiers });
    } catch { /* sans service worker, rien à faire */ }
  },
};

function route() {
  const [, nom = 'accueil', param] = location.hash.split('/');
  return { nom, param };
}

function bandeaux() {
  let h = '';
  if (!stockage.disponible) h += `<p class="alerte">Stockage indisponible (navigation privée ?) : rien ne sera enregistré.</p>`;
  if (stockage.corrompu) h += `<p class="alerte">Des données illisibles ont été mises de côté. Exporte une sauvegarde depuis les réglages.</p>`;
  if (ctx.message) {
    h += `<p class="info" data-test="message">${esc(ctx.message)}</p>`;
    ctx.message = null;
  }
  return h;
}

let derniereRoute = null;

function rendre() {
  const changement = location.hash !== derniereRoute;
  derniereRoute = location.hash;
  const racine = document.getElementById('ecran');
  const { nom, param } = route();
  const ecran = ctx.etat.dates ? (ECRANS[nom] ?? accueil) : lancement;
  racine.innerHTML = bandeaux() + ecran.html(ctx, param);
  ecran.brancher?.(racine, ctx, param);
  if (changement) {
    const titre = racine.querySelector('h2');
    if (titre) {
      titre.setAttribute('tabindex', '-1');
      titre.focus();
    }
  }
  document.querySelector('nav').hidden = !ctx.etat.dates;
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('actif', a.getAttribute('href') === `#/${nom}`);
}

// Charge un contenu JSON : un tableau par défaut, un objet si `objet` est vrai ; `defaut` dans tous les autres cas.
async function chargerJSON(url, defaut, objet = false) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) return defaut;
    const donnees = await r.json();
    const attendu = objet
      ? donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees)
      : Array.isArray(donnees);
    return attendu ? donnees : defaut;
  } catch {
    return defaut;
  }
}

ctx.audio.addEventListener('ended', () => {
  const enCours = lireEnCours(store);
  if (enCours && enCours.etape === 'lecture') ecrireEnCours(store, { ...enCours, etape: 'notes', statut: 'complete' });
  ctx.lectureActive = false;
  if (route().nom === 'seance') {
    ctx.aller('#/seance/notes');
    return;
  }
  ctx.message = 'Ta séance est terminée : note-la.';
  if (route().nom === 'accueil') rendre();
});

ctx.audio.addEventListener('error', () => {
  if (!ctx.lectureActive) return;
  ctx.lectureActive = false;
  ecrireEnCours(store, null);
  ctx.message = 'Impossible de lire la séance. Vérifie ta connexion, ou choisis une séance déjà téléchargée.';
  ctx.aller('#/accueil');
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  ctx.invitationInstallation = e;
  if (route().nom === 'accueil') rendre();
});

window.addEventListener('appinstalled', () => {
  ctx.invitationInstallation = null;
  if (route().nom === 'accueil') rendre();
});

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => ctx.precharger())
    .catch(() => { /* hors ligne ou navigation privée : l'app fonctionne sans */ });
}

async function demarrer() {
  let virage;
  [ctx.catalogue, ctx.coeurs, ctx.fiches, virage] = await Promise.all([
    chargerJSON('contenu/seances.json', []),
    chargerJSON('contenu/coeurs.json', []),
    chargerJSON('contenu/fiches.json', []),
    chargerJSON('contenu/virage.json', null, true),
  ]);
  ctx.virage = normaliserVirage(virage);
  if (ctx.etat.dates && lireEnCours(store)) history.replaceState(null, '', '#/seance/notes');
  derniereRoute = location.hash;
  window.addEventListener('hashchange', rendre);
  rendre();
  enregistrerServiceWorker();
}

demarrer();
