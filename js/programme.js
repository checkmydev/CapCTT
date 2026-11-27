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

/** 0 = hors programme, 1 = intégrer, 2 = répétition, 3 = grand rayon, 4 = affûtage. */
export function phaseDu(date, dates) {
  if (diffJours(dates.debut, date) < 0 || diffJours(date, dates.ctt) < 0) return 0;
  const r = diffJours(dates.repetition, date);
  const c = diffJours(date, dates.ctt);
  if (c <= 10) return 4;
  if (r < -7) return 1;
  if (r <= 2) return 2;
  return 3;
}

const ROTATION_PHASE_3 = [11, 12, 13, 7];

/** Séance prévue un jour donné : { phase, coeur (ou null), libre, course }. */
export function seanceDuJour(date, dates) {
  const phase = phaseDu(date, dates);
  const base = { phase, coeur: null, libre: false, course: false };
  if (phase === 0) return base;

  if (phase === 1) {
    const d = diffJours(dates.debut, date);
    const semaine = Math.floor(d / 7);
    const jour = d % 7;
    if (jour === 6) return { ...base, libre: true };
    if (semaine < 2) return { ...base, coeur: jour + 1 };
    const k = (semaine - 2) * 6 + jour;
    return { ...base, coeur: (k % 8) + 1 };
  }

  if (phase === 2) {
    const r = diffJours(dates.repetition, date);
    if (r <= -2) return { ...base, coeur: (r + 7) % 2 === 0 ? 9 : 7 };
    if (r === -1) return { ...base, coeur: 14 };
    if (r === 0) return { ...base, course: true };
    if (r === 1) return { ...base, coeur: 10 };
    return { ...base, libre: true };
  }

  if (phase === 3) {
    const d = diffJours(ajouterJours(dates.repetition, 3), date);
    const jour = d % 7;
    if (jour === 6) return { ...base, libre: true };
    const n = Math.floor(d / 7) * 6 + jour;
    return { ...base, coeur: ROTATION_PHASE_3[n % 4] };
  }

  const c = diffJours(date, dates.ctt);
  if (c === 0) return { ...base, course: true };
  if (c === 1) return { ...base, coeur: 14 };
  return { ...base, coeur: 13 };
}
