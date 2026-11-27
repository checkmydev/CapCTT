// Moteur du programme Cap CTT — fonctions pures, sans dépendance au DOM.

const JOUR_MS = 86400000;

function versUTC(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, j);
}

export function ajouterJours(iso, n) {
  return new Date(versUTC(iso) + n * JOUR_MS).toISOString().slice(0, 10);
}

/** Nombre de jours de `de` à `a` (négatif si `a` est avant `de`). */
export function diffJours(de, a) {
  return Math.round((versUTC(a) - versUTC(de)) / JOUR_MS);
}

const RE_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Retourne la liste des erreurs (vide si les dates sont cohérentes). */
export function validerDates(dates) {
  const erreurs = [];
  for (const cle of ['debut', 'repetition', 'ctt']) {
    if (!dates || !RE_ISO.test(dates[cle] ?? '')) erreurs.push(`Date « ${cle} » manquante ou invalide`);
  }
  if (erreurs.length) return erreurs;
  if (diffJours(dates.debut, dates.repetition) < 1) erreurs.push('La répétition doit être après la date de début');
  if (diffJours(dates.repetition, dates.ctt) < 14) erreurs.push('Le CTT doit être au moins 14 jours après la répétition');
  return erreurs;
}
