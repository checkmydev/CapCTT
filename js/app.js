// Démarrage, contexte partagé et routage de Cap CTT.
import { creerStockage } from './stockage.js';
import { aujourdhuiLocal } from './programme.js';
import { esc } from './vue.js';
import * as lancement from './ecrans/lancement.js';
import * as accueil from './ecrans/accueil.js';

const ECRANS = { accueil };

const store = (() => {
  try { return globalThis.localStorage; } catch { return undefined; }
})();
const stockage = creerStockage(store);
const parametres = new URLSearchParams(location.search);

const ctx = {
  store,
  stockage,
  etat: stockage.charger(),
  catalogue: [],
  coeurs: [],
  message: null,
  lectureActive: false,
  audio: document.getElementById('lecteur'),
  aujourdhui: () => parametres.get('jour') || aujourdhuiLocal(),
  maj(etat) {
    ctx.etat = etat;
    if (!stockage.sauver(etat) && stockage.disponible) {
      ctx.message = "Attention : tes données n'ont pas pu être enregistrées (stockage plein ou bloqué).";
    }
  },
  aller(route) {
    if (location.hash === route) rendre();
    else location.hash = route;
  },
  rendre: () => rendre(),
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

function rendre() {
  const racine = document.getElementById('ecran');
  const { nom, param } = route();
  const ecran = ctx.etat.dates ? (ECRANS[nom] ?? accueil) : lancement;
  racine.innerHTML = bandeaux() + ecran.html(ctx, param);
  ecran.brancher?.(racine, ctx, param);
  document.querySelector('nav').hidden = !ctx.etat.dates;
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('actif', a.getAttribute('href') === `#/${nom}`);
}

async function chargerJSON(url, defaut) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    return r.ok ? await r.json() : defaut;
  } catch {
    return defaut;
  }
}

async function demarrer() {
  [ctx.catalogue, ctx.coeurs] = await Promise.all([
    chargerJSON('contenu/seances.json', []),
    chargerJSON('contenu/coeurs.json', []),
  ]);
  window.addEventListener('hashchange', rendre);
  rendre();
}

demarrer();
