import { esc, formDates, lireDates } from '../vue.js';
import { definirDates } from '../etat.js';

export const PRUDENCE = "Écoute les séances assis, dans un endroit calme. Jamais en conduisant, sur une remontée mécanique ou en skiant. Seule la capsule « avant de chausser » s'écoute debout, à l'arrêt.";

export function html(ctx) {
  const defaut = { debut: ctx.aujourdhui(), repetition: '2027-01-23', ctt: '2027-03-29' };
  return `
    <section class="carte forte">
      <h2>Bienvenue</h2>
      <p>Chaque jour jusqu'au CTT : comprendre le geste, l'intégrer en séance, le produire sur la neige, et te persuader que tu peux le faire.</p>
      <p class="avertissement">${esc(PRUDENCE)}</p>
    </section>
    <section class="carte">
      <h2>Tes dates</h2>
      ${formDates(defaut)}
      <p class="erreur" id="erreurs" role="alert"></p>
      <button class="bouton" id="commencer">Commencer</button>
    </section>`;
}

export function brancher(racine, ctx) {
  racine.querySelector('#commencer').addEventListener('click', () => {
    const { etat, erreurs } = definirDates(ctx.etat, lireDates(racine));
    if (erreurs.length) {
      racine.querySelector('#erreurs').textContent = erreurs.join(' · ');
      return;
    }
    ctx.maj(etat);
    ctx.aller('#/accueil');
  });
}
