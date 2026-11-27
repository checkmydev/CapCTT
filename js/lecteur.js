// Séance en cours, mémorisée à part pour survivre à un rechargement ou à la fermeture de la page.
export const CLE_EN_COURS = 'capctt.enCours';

export function lireEnCours(store) {
  try {
    const texte = store?.getItem(CLE_EN_COURS);
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

export function ecrireEnCours(store, valeur) {
  try {
    if (valeur) store.setItem(CLE_EN_COURS, JSON.stringify(valeur));
    else store.removeItem(CLE_EN_COURS);
  } catch {
    // stockage indisponible : la reprise après rechargement ne sera simplement pas possible
  }
}
