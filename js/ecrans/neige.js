// Sur la neige : bilan de la journée de ski et éducatifs personnels du thème du jour.
import { esc, dateFr } from '../vue.js';
import { ficheDe } from '../contenu.js';
import {
  PENTES, themeDuJour, bilanNeigeDu, enregistrerBilanNeige, educatifsPersoDe, ajouterEducatifPerso,
  retirerEducatifPerso, horodatageLocal,
} from '../etat.js';

const INTENTIONS = [['oui', 'Oui'], ['partiel', 'En partie'], ['non', 'Non']];

export function html(ctx) {
  const jour = ctx.aujourdhui();
  const theme = themeDuJour(ctx.etat, jour);
  const fiche = ficheDe(ctx.fiches, theme);
  const titre = ctx.coeurs.find((c) => c.coeur === theme)?.titre;
  const bilan = bilanNeigeDu(ctx.etat, jour);
  const pente = bilan?.pente ?? ctx.etat.neige.at(-1)?.pente;
  return `
    <section class="carte forte">
      <h2>Bilan de ma journée de ski</h2>
      <p class="petit">${esc(dateFr(jour))} · thème ${esc(theme)}${titre ? ` : ${esc(titre)}` : ''}</p>
      ${fiche?.intention ? `<p>Ta consigne du jour : <strong>${esc(fiche.intention)}</strong></p>` : ''}
      ${bilan ? `<p class="petit">Tu as déjà fait ton bilan aujourd'hui : l'enregistrer à nouveau le remplace.</p>` : ''}
    </section>
    <section class="carte">
      <h3 id="q-intention">As-tu tenu ta consigne ?</h3>
      <div class="echelle choix" role="radiogroup" aria-labelledby="q-intention">
        ${INTENTIONS.map(([valeur, nom]) => `<label><input type="radio" name="intention" value="${esc(valeur)}"${bilan?.intention === valeur ? ' checked' : ''}><span>${esc(nom)}</span></label>`).join('')}
      </div>
      <label>Pente la plus raide skiée
        <select id="pente">${PENTES.map((p) => `<option value="${esc(p)}"${p === pente ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select>
      </label>
      <label>Une preuve : un moment où ça a marché <span class="petit">(facultatif)</span>
        <textarea id="preuve-neige" rows="2"></textarea>
      </label>
      <p class="erreur" id="erreur" role="alert"></p>
      <button class="bouton" id="enregistrer-bilan" type="button">Enregistrer mon bilan</button>
      <a class="bouton secondaire" href="#/accueil">Retour</a>
    </section>
    <section class="carte">
      <h2>Mes éducatifs pour ce thème</h2>
      <div id="educatifs-perso">${listeEducatifs(ctx, theme)}</div>
      <label>Ajouter un éducatif à moi pour ce thème
        <input type="text" id="educatif-perso" maxlength="200" autocomplete="off">
      </label>
      <button class="bouton secondaire" id="ajouter-educatif" type="button">Ajouter</button>
    </section>`;
}

function listeEducatifs(ctx, theme) {
  const educatifs = educatifsPersoDe(ctx.etat, theme);
  if (!educatifs.length) return `<p class="petit">Pas encore d'éducatif à toi pour ce thème. Ils s'ajouteront à ceux de la fiche, sur l'accueil.</p>`;
  return `<ul class="educatifs-perso" data-test="educatifs-perso">${educatifs.map((texte, i) => `
        <li><span>${esc(texte)}</span>
          <button class="lien" type="button" data-retirer="${esc(i)}" aria-label="${esc(`Retirer : ${texte}`)}">Retirer</button></li>`).join('')}
      </ul>`;
}

export function brancher(racine, ctx) {
  const jour = ctx.aujourdhui();
  const theme = themeDuJour(ctx.etat, jour);

  racine.querySelector('#enregistrer-bilan').addEventListener('click', () => {
    const { etat, erreurs } = enregistrerBilanNeige(ctx.etat, {
      date: horodatageLocal(),
      jour,
      intention: racine.querySelector('input[name="intention"]:checked')?.value,
      pente: racine.querySelector('#pente').value,
      theme,
      preuve: racine.querySelector('#preuve-neige').value,
    });
    if (erreurs.length) {
      racine.querySelector('#erreur').textContent = erreurs.join(' · ');
      return;
    }
    if (ctx.maj(etat)) ctx.message = 'Bilan enregistré.';
    ctx.aller('#/accueil');
  });

  // Les éducatifs sont mis à jour sur place : un bilan en cours de saisie n'est pas effacé.
  const zone = racine.querySelector('#educatifs-perso');
  const champ = racine.querySelector('#educatif-perso');
  const ajouter = () => {
    const etat = ajouterEducatifPerso(ctx.etat, theme, champ.value);
    if (etat !== ctx.etat) {
      ctx.maj(etat);
      zone.innerHTML = listeEducatifs(ctx, theme);
    }
    champ.value = '';
    champ.focus();
  };
  racine.querySelector('#ajouter-educatif').addEventListener('click', ajouter);
  champ.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    ajouter();
  });
  zone.addEventListener('click', (e) => {
    const bouton = e.target.closest('[data-retirer]');
    if (!bouton) return;
    ctx.maj(retirerEducatifPerso(ctx.etat, theme, Number(bouton.dataset.retirer)));
    zone.innerHTML = listeEducatifs(ctx, theme);
    champ.focus();
  });
}
