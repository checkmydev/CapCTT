// Stockage local de Cap CTT : tout reste sur le téléphone.
import { validerDates } from './programme.js';

export const CLE = 'capctt.v1';
export const VERSION = 1;
const LISTES = ['seances', 'preuves', 'explications', 'neige', 'educatifsPerso', 'quotidien'];

export function etatVide() {
  return {
    version: VERSION, dates: null, palier: 1, palierDepuis: null,
    seances: [], preuves: [], explications: [], neige: [], educatifsPerso: [], quotidien: [],
  };
}

function normaliser(brut) {
  if (!brut || typeof brut !== 'object' || brut.version !== VERSION) throw new Error('Format non reconnu');
  const etat = etatVide();
  // dates gardées seulement si le programme les accepte
  etat.dates = brut.dates && typeof brut.dates === 'object' && validerDates(brut.dates).length === 0 ? brut.dates : null;
  // palier : entier 1..6, chaîne numérique acceptée
  const palier = typeof brut.palier === 'string' && brut.palier.trim() !== '' ? Number(brut.palier) : brut.palier;
  etat.palier = Number.isInteger(palier) && palier >= 1 && palier <= 6 ? palier : 1;
  // date du dernier changement de palier : chaîne non vide, sinon null
  etat.palierDepuis = typeof brut.palierDepuis === 'string' && brut.palierDepuis.trim() !== '' ? brut.palierDepuis : null;
  // listes : seulement des objets non nuls
  for (const cle of LISTES) {
    etat[cle] = Array.isArray(brut[cle]) ? brut[cle].filter((x) => x !== null && typeof x === 'object' && !Array.isArray(x)) : [];
  }
  return etat;
}

export function exporterJSON(etat) {
  return JSON.stringify(etat, null, 2);
}

export function importerJSON(texte) {
  let brut;
  try {
    brut = JSON.parse(texte);
  } catch {
    throw new Error('JSON invalide');
  }
  return normaliser(brut);
}

export function creerStockage(store) {
  let disponible = false;
  try {
    store.setItem('__capctt_test', '1');
    store.removeItem('__capctt_test');
    disponible = true;
  } catch {
    disponible = false;
  }

  // première clé de copie libre : .corrompu, .corrompu.2, .corrompu.3…
  function cleLibre() {
    let cle = `${CLE}.corrompu`;
    for (let n = 2; store.getItem(cle) !== null; n++) cle = `${CLE}.corrompu.${n}`;
    return cle;
  }

  const api = {
    disponible,
    corrompu: false,
    ecritureBloquee: false,
    charger() {
      if (!disponible) return etatVide();
      let texte;
      try {
        texte = store.getItem(CLE);
      } catch {
        api.ecritureBloquee = true;
        return etatVide();
      }
      if (!texte) return etatVide();
      try {
        return importerJSON(texte);
      } catch {
        api.corrompu = true;
        // copie de secours sans écraser une précédente ; si elle échoue, on bloque l'écriture
        try {
          store.setItem(cleLibre(), texte);
        } catch {
          api.ecritureBloquee = true;
        }
        return etatVide();
      }
    },
    sauver(etat) {
      if (!disponible || api.ecritureBloquee) return false;
      try {
        store.setItem(CLE, exporterJSON(etat));
        return true;
      } catch {
        return false;
      }
    },
  };
  return api;
}
