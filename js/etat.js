// Transitions d'état de Cap CTT — fonctions pures : elles renvoient un nouvel état.
import {
  validerDates, nouveauPalier, PALIER_MAX, seanceDuJour, palierPour, inductionDu, fichierSeance, ajouterJours,
} from './programme.js';

export function horodatageLocal(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function definirDates(etat, dates) {
  const erreurs = validerDates(dates);
  if (erreurs.length) return { etat, erreurs };
  return { etat: { ...etat, dates: { debut: dates.debut, repetition: dates.repetition, ctt: dates.ctt } }, erreurs: [] };
}

/** Ajoute une séance et applique la règle de montée de palier (le changement est daté). */
export function enregistrerSeance(etat, seance) {
  const seances = [...etat.seances, seance];
  const palier = nouveauPalier(etat.palier, seances, etat.palierDepuis);
  const palierDepuis = palier !== etat.palier ? seance.date : etat.palierDepuis;
  return { ...etat, seances, palier, palierDepuis };
}

export function changerPalier(etat, palier, quand) {
  if (!Number.isInteger(palier) || palier < 1 || palier > PALIER_MAX || palier === etat.palier) return etat;
  return { ...etat, palier, palierDepuis: quand };
}

export function ajouterPreuve(etat, texte, source, date) {
  const t = String(texte ?? '').trim();
  if (!t) return etat;
  return { ...etat, preuves: [...etat.preuves, { date, texte: t, source }] };
}

export function dernieresPreuves(etat, n = 3) {
  return etat.preuves.slice(-n).reverse();
}

export function quotidienDu(etat, jour) {
  return etat.quotidien.find((q) => q.date === jour) ?? { date: jour, mobilite: false, respiration: false, sommeil: null };
}

export function enregistrerQuotidien(etat, jour, champs) {
  const ligne = { ...quotidienDu(etat, jour), ...champs, date: jour };
  const autres = etat.quotidien.filter((q) => q.date !== jour);
  return { ...etat, quotidien: [...autres, ligne].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function seanceChoisie(etat, coeur, jour) {
  const palier = palierPour(coeur, etat.palier);
  const induction = inductionDu(jour, etat.dates);
  return { coeur, palier, induction, fichier: fichierSeance(coeur, palier, induction) };
}

/** Séance prévue ce jour-là, avec palier, induction et fichier (null si libre, course ou hors programme). */
export function seanceProposee(etat, jour) {
  const s = seanceDuJour(jour, etat.dates);
  if (s.coeur === null) return { ...s, palier: null, induction: null, fichier: null };
  return { ...s, ...seanceChoisie(etat, s.coeur, jour) };
}

/** Fichiers à garder hors ligne : la capsule et les `n` prochaines séances prévues. */
export function aPrecharger(etat, jour, n = 3) {
  const fichiers = ['capsule.mp3'];
  for (let i = 0; i < 21 && fichiers.length <= n; i++) {
    const s = seanceProposee(etat, ajouterJours(jour, i));
    if (s.fichier && !fichiers.includes(s.fichier)) fichiers.push(s.fichier);
  }
  return fichiers;
}

/** Ajoute une explication écrite par le skieur pour une fiche (texte vide ou fiche invalide : état inchangé). */
export function ajouterExplication(etat, fiche, texte, date) {
  const t = String(texte ?? '').trim();
  if (!t || !Number.isInteger(fiche) || fiche < 1 || fiche > 14) return etat;
  return { ...etat, explications: [...etat.explications, { date, fiche, texte: t }] };
}

/** Explications d'une fiche, la plus récente d'abord. */
export function explicationsDe(etat, fiche) {
  return etat.explications
    .filter((x) => x.fiche === fiche && typeof x.texte === 'string' && x.texte.trim() !== '')
    .reverse();
}

const estCoeur = (n) => Number.isInteger(n) && n >= 1 && n <= 14;

/**
 * Thème à travailler sur la neige : le cœur de la séance du jour si elle en a un,
 * sinon celui de la dernière séance enregistrée, sinon 3 (le pied extérieur, tôt).
 */
export function themeDuJour(etat, jour) {
  const prevu = etat.dates ? seanceDuJour(jour, etat.dates).coeur : null;
  if (prevu !== null) return prevu;
  for (let i = etat.seances.length - 1; i >= 0; i--) if (estCoeur(etat.seances[i].coeur)) return etat.seances[i].coeur;
  return 3;
}

export const PENTES = ['verte', 'bleue', 'rouge', 'rouge raide', 'noire'];
const INTENTIONS = ['oui', 'partiel', 'non'];

export function bilanNeigeDu(etat, jour) {
  return etat.neige.find((b) => b.jour === jour) ?? null;
}

/**
 * Bilan d'une journée de ski : un seul par jour (le nouveau remplace celui du même jour).
 * Une preuve non vide est ajoutée au journal avec la source « neige ».
 * Renvoie { etat, erreurs } ; en cas d'erreur l'état est inchangé.
 */
export function enregistrerBilanNeige(etat, { date, jour, intention, pente, theme, preuve } = {}) {
  const erreurs = [];
  if (!INTENTIONS.includes(intention)) erreurs.push('Dis si tu as tenu ta consigne : oui, en partie ou non.');
  if (!PENTES.includes(pente)) erreurs.push('Choisis la pente la plus raide skiée.');
  if (erreurs.length) return { etat, erreurs };
  const autres = etat.neige.filter((b) => b.jour !== jour);
  const neige = [...autres, { date, jour, intention, pente, theme }]
    .sort((a, b) => String(a.jour ?? '').localeCompare(String(b.jour ?? '')));
  return { etat: ajouterPreuve({ ...etat, neige }, preuve, 'neige', date), erreurs: [] };
}

const educatifDuTheme = (theme) => (x) => x.theme === theme && typeof x.texte === 'string' && x.texte.trim() !== '';

/** Textes des éducatifs personnels d'un thème, dans l'ordre d'ajout. */
export function educatifsPersoDe(etat, theme) {
  return etat.educatifsPerso.filter(educatifDuTheme(theme)).map((x) => x.texte);
}

export function ajouterEducatifPerso(etat, theme, texte) {
  const t = String(texte ?? '').trim();
  if (!t || !estCoeur(theme) || educatifsPersoDe(etat, theme).includes(t)) return etat;
  return { ...etat, educatifsPerso: [...etat.educatifsPerso, { theme, texte: t }] };
}

/** Retire le `index`-ième éducatif personnel du thème (index dans la liste de educatifsPersoDe). */
export function retirerEducatifPerso(etat, theme, index) {
  const positions = [];
  etat.educatifsPerso.forEach((x, i) => { if (educatifDuTheme(theme)(x)) positions.push(i); });
  if (!Number.isInteger(index) || index < 0 || index >= positions.length) return etat;
  return { ...etat, educatifsPerso: etat.educatifsPerso.filter((_, i) => i !== positions[index]) };
}
