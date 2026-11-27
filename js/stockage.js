// Stockage local de Cap CTT : tout reste sur le téléphone.

export const CLE = 'capctt.v1';
export const VERSION = 1;
const LISTES = ['seances', 'preuves', 'explications', 'neige', 'educatifsPerso', 'quotidien'];

export function etatVide() {
  return {
    version: VERSION, dates: null, palier: 1,
    seances: [], preuves: [], explications: [], neige: [], educatifsPerso: [], quotidien: [],
  };
}

function normaliser(brut) {
  if (!brut || typeof brut !== 'object' || brut.version !== VERSION) throw new Error('Format non reconnu');
  const etat = etatVide();
  etat.dates = brut.dates ?? null;
  etat.palier = Number.isInteger(brut.palier) && brut.palier >= 1 && brut.palier <= 6 ? brut.palier : 1;
  for (const cle of LISTES) etat[cle] = Array.isArray(brut[cle]) ? brut[cle] : [];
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

  return {
    disponible,
    corrompu: false,
    charger() {
      if (!disponible) return etatVide();
      const texte = store.getItem(CLE);
      if (!texte) return etatVide();
      try {
        return importerJSON(texte);
      } catch {
        store.setItem(`${CLE}.corrompu`, texte);
        this.corrompu = true;
        return etatVide();
      }
    },
    sauver(etat) {
      if (!disponible) return false;
      store.setItem(CLE, exporterJSON(etat));
      return true;
    },
  };
}
