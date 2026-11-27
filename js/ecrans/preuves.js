import { esc, dateFr } from '../vue.js';
import { ajouterPreuve, horodatageLocal } from '../etat.js';

export function html(ctx) {
  const liste = [...ctx.etat.preuves].reverse();
  return `
    <section class="carte forte">
      <h2>Journal des preuves</h2>
      <p>Un virage, un moment où ça a marché. Une phrase suffit. Avant chaque séance, tes dernières preuves te seront rappelées.</p>
      <textarea id="preuve" aria-label="Ta preuve" rows="2" placeholder="Ex. : première rouge raide sans me bloquer"></textarea>
      <button class="bouton" id="ajouter">Ajouter</button>
    </section>
    <section class="carte">
      <h2>${esc(liste.length)} preuve(s)</h2>
      <ul class="preuves" data-test="liste-preuves">
        ${liste.map((p) => `<li><span class="petit">${esc(dateFr(p.date.slice(0, 10)))}</span><br>${esc(p.texte)}</li>`).join('')}
      </ul>
    </section>`;
}

export function brancher(racine, ctx) {
  racine.querySelector('#ajouter').addEventListener('click', () => {
    const etat = ajouterPreuve(ctx.etat, racine.querySelector('#preuve').value, 'libre', horodatageLocal());
    if (etat === ctx.etat) return;
    ctx.maj(etat);
    ctx.rendre();
  });
}
