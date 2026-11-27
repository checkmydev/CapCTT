// Lecture prudente des contenus pédagogiques (fiches.json, virage.json) — fonctions pures.
// Ces fichiers peuvent manquer ou être incomplets : l'app doit rester utilisable.

const texte = (v) => (typeof v === 'string' ? v : '');
const textes = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim() !== '') : []);
const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Fiche du cœur demandé, avec tous ses champs au bon type ; null si elle n'existe pas. */
export function ficheDe(fiches, coeur) {
  const brute = Array.isArray(fiches) ? fiches.find((f) => estObjet(f) && f.coeur === coeur) : null;
  if (!brute) return null;
  return {
    coeur,
    principe: textes(brute.principe),
    erreurs: textes(brute.erreurs),
    limites: textes(brute.limites),
    question: texte(brute.question),
    reference: texte(brute.reference),
    intention: texte(brute.intention),
    educatifs: textes(brute.educatifs),
  };
}

/** Première phrase d'un texte (jusqu'au premier point, point d'interrogation ou d'exclamation final). */
export function premierePhrase(valeur) {
  const t = texte(valeur).trim();
  const m = /^.*?[.!?…](?=\s|$)/s.exec(t);
  return (m ? m[0] : t).trim();
}

/** Schéma du virage vérifié ; null s'il est absent ou inutilisable. */
export function normaliserVirage(brut) {
  if (!estObjet(brut) || !Array.isArray(brut.phases)) return null;
  const phases = brut.phases
    .filter((p) => estObjet(p) && texte(p.id) !== '' && texte(p.nom) !== '')
    .map((p) => ({ id: p.id, nom: p.nom, resume: texte(p.resume) }));
  if (!phases.length) return null;
  const dimensions = (Array.isArray(brut.dimensions) ? brut.dimensions : [])
    .filter((d) => estObjet(d) && texte(d.id) !== '' && texte(d.nom) !== '')
    .map((d) => ({ id: d.id, nom: d.nom }));
  const cases = {};
  for (const p of phases) {
    const ligne = estObjet(brut.cases) && estObjet(brut.cases[p.id]) ? brut.cases[p.id] : {};
    cases[p.id] = {};
    for (const d of dimensions) if (texte(ligne[d.id]) !== '') cases[p.id][d.id] = ligne[d.id];
  }
  return { phases, dimensions, cases, note: texte(brut.note) };
}
