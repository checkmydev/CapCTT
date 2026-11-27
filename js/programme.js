// Moteur du programme Cap CTT — fonctions pures, sans dépendance au DOM.

const JOUR_MS = 86400000;

function versUTC(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, j);
}

/** Date locale du jour au format AAAA-MM-JJ (pas UTC). */
export function aujourdhuiLocal(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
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
    const d = dates?.[cle] ?? '';
    // la date doit exister au calendrier (pas de 30 février)
    if (!RE_ISO.test(d) || ajouterJours(d, 0) !== d) erreurs.push(`Date « ${cle} » manquante ou invalide`);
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
    return { ...base, coeur: ((k + 6) % 8) + 1 };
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

export const PALIERS = ['verte large', 'bleue', 'rouge', 'rouge raide', 'noire', 'pente du CTT'];
export const PALIER_MAX = PALIERS.length;
export const SEUIL_PEUR = 3;

export function coeurDependPalier(coeur) {
  return Number.isInteger(coeur) && coeur >= 1 && coeur <= 8;
}

/** Palier dans lequel se déroule la séance (null si sans objet). */
export function palierPour(coeur, palierAtteint) {
  if (coeurDependPalier(coeur)) return palierAtteint;
  if ([9, 11, 12, 13].includes(coeur)) return PALIER_MAX;
  return null;
}

/**
 * Palier après prise en compte de l'historique (montée uniquement ; redescente manuelle ailleurs).
 * Ne compte que les séances postérieures à la dernière séance faite à un palier supérieur et,
 * si `depuis` (ISO, date ou date-heure du dernier changement de palier) est fourni, postérieures à `depuis`.
 */
export function nouveauPalier(palier, seances, depuis = null) {
  // copie triée par date ISO (tri stable ; date absente = '', l'ordre du tableau est alors conservé)
  let triees = [...seances].sort((x, y) => (x.date ?? '').localeCompare(y.date ?? ''));
  if (depuis) triees = triees.filter((x) => (x.date ?? '') > depuis);
  const faite = (x) => x.statut === 'complete' && coeurDependPalier(x.coeur);
  let debut = 0;
  triees.forEach((x, i) => { if (faite(x) && Number(x.palier) > palier) debut = i + 1; });
  const valables = triees.slice(debut).filter((x) => faite(x) && Number(x.palier) === palier);
  if (valables.length < 2) return palier;
  const calme = (x) => {
    if (x.peurApres === null || x.peurApres === undefined || x.peurApres === '') return false;
    const n = Number(x.peurApres);
    return Number.isFinite(n) && n <= SEUIL_PEUR;
  };
  if (valables.slice(-2).every(calme)) return Math.min(palier + 1, PALIER_MAX);
  return palier;
}

export function inductionDu(date, dates) {
  return Math.abs(diffJours(dates.debut, date)) % 2 === 0 ? 'A' : 'B';
}

export function fichierSeance(coeur, palier, induction) {
  if (coeur === null) return 'capsule.mp3';
  if (coeurDependPalier(coeur) && !(Number.isInteger(palier) && palier >= 1 && palier <= PALIER_MAX)) {
    throw new Error(`Palier invalide pour le cœur ${coeur} : ${palier}`);
  }
  const nn = String(coeur).padStart(2, '0');
  return coeurDependPalier(coeur) ? `c${nn}_p${palier}_${induction}.mp3` : `c${nn}_${induction}.mp3`;
}
