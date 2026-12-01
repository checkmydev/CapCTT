// Petits utilitaires d'affichage.
const ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(valeur) {
  return String(valeur ?? '').replace(/[&<>"']/g, (c) => ENTITES[c]);
}

export function dateFr(jour) {
  const [a, m, j] = jour.split('-').map(Number);
  return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Date courte : « 23 nov. ». */
export function dateCourte(jour) {
  const [a, m, j] = jour.split('-').map(Number);
  return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function echelle(nom, min, max, valeur, legendeMin, legendeMax, etiquette) {
  const nomAccessible = etiquette ? ` aria-label="${esc(etiquette)}"` : '';
  let h = `<div class="echelle" role="radiogroup"${nomAccessible}>`;
  for (let v = min; v <= max; v++) {
    h += `<label><input type="radio" name="${esc(nom)}" value="${esc(v)}"${valeur === v ? ' checked' : ''}><span>${esc(v)}</span></label>`;
  }
  return `${h}</div><div class="legende"><span>${esc(legendeMin)}</span><span>${esc(legendeMax)}</span></div>`;
}

export function valeurEchelle(racine, nom) {
  const coche = racine.querySelector(`input[name="${nom}"]:checked`);
  return coche ? Number(coche.value) : null;
}

export function formDates(d) {
  return `
    <label>Début du programme <input type="date" id="d-debut" value="${esc(d.debut)}"></label>
    <label>Répétition (passage de janvier) <input type="date" id="d-repetition" value="${esc(d.repetition)}"></label>
    <label>CTT visé <input type="date" id="d-ctt" value="${esc(d.ctt)}"></label>`;
}

export function lireDates(racine) {
  const v = (id) => racine.querySelector(`#${id}`).value;
  return { debut: v('d-debut'), repetition: v('d-repetition'), ctt: v('d-ctt') };
}
