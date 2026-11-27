import { esc, formDates, lireDates } from '../vue.js';
import { PALIERS } from '../programme.js';
import { definirDates, changerPalier, horodatageLocal } from '../etat.js';
import { exporterJSON, importerJSON } from '../stockage.js';
import { ecrireEnCours } from '../lecteur.js';
import { PRUDENCE } from './lancement.js';

export function html(ctx) {
  const e = ctx.etat;
  return `
    <section class="carte">
      <h2>Mes dates</h2>
      ${formDates(e.dates)}
      <p class="erreur" id="erreurs" role="alert"></p>
      <button class="bouton secondaire" id="maj-dates">Mettre à jour</button>
    </section>
    <section class="carte">
      <h2>Palier de pente</h2>
      <p data-test="palier">Palier ${esc(e.palier)} : ${esc(PALIERS[e.palier - 1])}</p>
      <p class="petit">Tu montes tout seul après deux séances complètes avec une tension de 3 ou moins. Tu peux redescendre quand tu veux.</p>
      <button class="bouton secondaire" id="redescendre"${e.palier <= 1 ? ' disabled' : ''}>Redescendre d'un palier</button>
    </section>
    <section class="carte">
      <h2>Mon accueil</h2>
      <label class="case"><input type="checkbox" id="opt-routine"${ctx.routineActive?.() ? ' checked' : ''}> Suivre ma routine du jour</label>
      <p class="petit">Mobilité, respiration et sommeil, à cocher chaque jour sur l'accueil. À activer seulement si ça t'aide.</p>
    </section>
    <section class="carte">
      <h2>Sauvegarde</h2>
      <p class="petit">Tes données restent sur ce téléphone. Exporte-les de temps en temps, ou pour changer de téléphone.</p>
      <button class="bouton secondaire" id="exporter">Exporter mes données</button>
      <label class="bouton secondaire">Importer une sauvegarde
        <input type="file" id="importer" accept="application/json,.json" hidden>
      </label>
      <p class="erreur" id="erreur-import" role="alert"></p>
    </section>
    <section class="carte">
      <h2>Prudence</h2>
      <p>${esc(PRUDENCE)}</p>
      <p class="petit">L'échelle de pente sert à apaiser une tension excessive. Sur la neige, monte en raideur progressivement, avec ton entraîneur.</p>
    </section>`;
}

export function brancher(racine, ctx) {
  racine.querySelector('#maj-dates').addEventListener('click', () => {
    const { etat, erreurs } = definirDates(ctx.etat, lireDates(racine));
    if (erreurs.length) {
      racine.querySelector('#erreurs').textContent = erreurs.join(' · ');
      return;
    }
    if (ctx.maj(etat)) ctx.message = 'Dates mises à jour.';
    ctx.rendre();
  });

  racine.querySelector('#redescendre').addEventListener('click', () => {
    ctx.maj(changerPalier(ctx.etat, ctx.etat.palier - 1, horodatageLocal()));
    ctx.rendre();
  });

  racine.querySelector('#opt-routine').addEventListener('change', (ev) => ctx.definirRoutine(ev.target.checked));

  racine.querySelector('#exporter').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([exporterJSON(ctx.etat)], { type: 'application/json' }));
    const lien = Object.assign(document.createElement('a'), { href: url, download: `cap-ctt-${ctx.aujourdhui()}.json` });
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  racine.querySelector('#importer').addEventListener('change', async (ev) => {
    const champ = ev.target;
    const fichier = champ.files[0];
    if (!fichier) return;
    try {
      const etat = importerJSON(await fichier.text());
      if (!confirm('Remplacer toutes tes données par cette sauvegarde ?')) return;
      ecrireEnCours(ctx.store, null);
      if (ctx.maj(etat)) ctx.message = etat.dates ? 'Sauvegarde importée.' : 'Sauvegarde importée : indique à nouveau tes dates.';
      ctx.aller('#/accueil');
    } catch (e) {
      racine.querySelector('#erreur-import').textContent = `Import impossible : ${e.message}`;
    } finally {
      champ.value = '';
    }
  });
}
