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

// ——— Livret hebdomadaire de l'école de ski : trois fondamentaux notés de 0 à 3 ———

export const NIVEAUX = ['Fait défaut', 'Parfois respecté', 'Plutôt bien respecté', 'Acquis'];

/** Les trois fondamentaux du livret, dans l'ordre d'affichage, avec les fiches qui les travaillent. */
export const FONDAMENTAUX = [
  { id: 'inclinaison', nom: 'Inclinaison', article: "l'inclinaison", fiches: [2] },
  { id: 'rotation', nom: 'Rotation', article: 'la rotation', fiches: [4, 7] },
  { id: 'charge', nom: 'Charge', article: 'la charge', fiches: [3, 6] },
];

export const LIMITES_LIVRET = { lieu: 80, commentaire: 500, motCoach: 1000, ressenti: 1000 };

// à niveau égal, la priorité va d'abord à la charge, puis à la rotation, puis à l'inclinaison
const ORDRE_PRIORITE = ['charge', 'rotation', 'inclinaison'];
const RE_JOUR = /^\d{4}-\d{2}-\d{2}$/;
const RE_ID_LIVRET = /^[A-Za-z0-9_-]{1,40}$/;
const estJour = (d) => typeof d === 'string' && RE_JOUR.test(d) && ajouterJours(d, 0) === d;
const texteNettoye = (v) => (typeof v === 'string' ? v.trim() : '');
const estNiveau = (n) => Number.isInteger(n) && n >= 0 && n < NIVEAUX.length;

/** Semaine proposée par défaut : du lundi au dimanche de la dernière semaine écoulée (dimanche compris). */
export function semaineParDefaut(jour) {
  const [a, m, j] = jour.split('-').map(Number);
  const jourSemaine = new Date(Date.UTC(a, m - 1, j)).getUTCDay(); // 0 = dimanche
  const fin = ajouterJours(jour, -jourSemaine);
  return { debut: ajouterJours(fin, -6), fin };
}

/**
 * Vérifie et nettoie une saisie de livret (sans l'identifiant).
 * Renvoie { livret, erreurs } ; livret vaut null s'il y a des erreurs.
 */
export function validerLivret(saisie) {
  const s = saisie && typeof saisie === 'object' ? saisie : {};
  const erreurs = [];
  if (!estJour(s.debut)) erreurs.push('Indique la date de début de la semaine.');
  if (!estJour(s.fin)) erreurs.push('Indique la date de fin de la semaine.');
  if (estJour(s.debut) && estJour(s.fin) && s.fin < s.debut) erreurs.push('La fin doit être le même jour que le début, ou après.');
  const fondamentaux = {};
  for (const f of FONDAMENTAUX) {
    const brut = s.fondamentaux?.[f.id];
    const niveau = brut && typeof brut === 'object' ? brut.niveau : undefined;
    if (!estNiveau(niveau)) erreurs.push(`Choisis un niveau pour ${f.article}.`);
    const commentaire = texteNettoye(brut?.commentaire);
    if (commentaire.length > LIMITES_LIVRET.commentaire) {
      erreurs.push(`Commentaire sur ${f.article} : ${LIMITES_LIVRET.commentaire} caractères au plus.`);
    }
    fondamentaux[f.id] = { niveau, commentaire };
  }
  const textes = { lieu: texteNettoye(s.lieu), motCoach: texteNettoye(s.motCoach), ressenti: texteNettoye(s.ressenti) };
  const noms = { lieu: 'Lieu', motCoach: 'Mot du coach', ressenti: 'Ton ressenti' };
  for (const cle of Object.keys(textes)) {
    if (textes[cle].length > LIMITES_LIVRET[cle]) erreurs.push(`${noms[cle]} : ${LIMITES_LIVRET[cle]} caractères au plus.`);
  }
  if (erreurs.length) return { livret: null, erreurs };
  return { livret: { debut: s.debut, fin: s.fin, lieu: textes.lieu, fondamentaux, motCoach: textes.motCoach, ressenti: textes.ressenti }, erreurs: [] };
}

export const estIdLivret = (id) => typeof id === 'string' && RE_ID_LIVRET.test(id);

// identifiant lisible et stable : la date de début, suffixée si elle est déjà prise
function nouvelIdLivret(etat, debut) {
  const pris = new Set(etat.livrets.map((l) => l.id));
  let id = `l${debut}`;
  for (let n = 2; pris.has(id); n++) id = `l${debut}-${n}`;
  return id;
}

const parDebut = (a, b) => a.debut.localeCompare(b.debut);

/**
 * Enregistre un livret ; s'il porte l'identifiant d'un livret existant, il le remplace (modification).
 * Renvoie { etat, erreurs } ; en cas d'erreur l'état est inchangé.
 */
export function enregistrerLivret(etat, saisie) {
  const { livret, erreurs } = validerLivret(saisie);
  if (saisie?.id !== undefined && !estIdLivret(saisie.id)) erreurs.push('Livret introuvable.');
  if (erreurs.length) return { etat, erreurs };
  const id = saisie.id ?? nouvelIdLivret(etat, livret.debut);
  const livrets = [...etat.livrets.filter((l) => l.id !== id), { id, ...livret }].sort(parDebut);
  return { etat: { ...etat, livrets }, erreurs: [] };
}

export function retirerLivret(etat, id) {
  if (!etat.livrets.some((l) => l.id === id)) return etat;
  return { ...etat, livrets: etat.livrets.filter((l) => l.id !== id) };
}

export function livretDe(etat, id) {
  return etat.livrets.find((l) => l.id === id) ?? null;
}

/** Livrets, le plus récent d'abord (à date égale, le dernier saisi d'abord). */
export function livretsTries(etat) {
  return [...etat.livrets].reverse().sort((a, b) => parDebut(b, a));
}

/** Pour chaque fondamental, ses niveaux semaine après semaine, du plus ancien au plus récent : [{ id, debut, niveau }]. */
export function evolution(etat) {
  const chrono = livretsTries(etat).reverse();
  return Object.fromEntries(FONDAMENTAUX.map((f) => [
    f.id, chrono.map((l) => ({ id: l.id, debut: l.debut, niveau: l.fondamentaux[f.id].niveau })),
  ]));
}

/**
 * Synthèse du dernier livret : points forts (niveau 2 ou 3), à travailler (0 ou 1),
 * priorité (niveau le plus bas) et tendance de chaque fondamental par rapport au livret précédent.
 * null s'il n'y a encore aucun livret.
 */
export function syntheseLivret(etat) {
  const [dernier, precedent] = livretsTries(etat);
  if (!dernier) return null;
  const niveau = (l, id) => l.fondamentaux[id].niveau;
  const pointsForts = FONDAMENTAUX.filter((f) => niveau(dernier, f.id) >= 2).map((f) => f.id);
  const aTravailler = FONDAMENTAUX.filter((f) => niveau(dernier, f.id) <= 1).map((f) => f.id);
  const priorite = ORDRE_PRIORITE.reduce((p, id) => (niveau(dernier, id) < niveau(dernier, p) ? id : p));
  const tendances = Object.fromEntries(FONDAMENTAUX.map((f) => {
    if (!precedent) return [f.id, null];
    const ecart = niveau(dernier, f.id) - niveau(precedent, f.id);
    return [f.id, ecart > 0 ? 'mieux' : ecart < 0 ? 'moins bien' : 'stable'];
  }));
  return { pointsForts, aTravailler, priorite, tendances };
}
