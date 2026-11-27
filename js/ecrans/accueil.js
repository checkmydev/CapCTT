import { esc } from '../vue.js';
import { lireEnCours } from '../lecteur.js';
import { PALIERS, diffJours } from '../programme.js';
import { seanceProposee, quotidienDu, enregistrerQuotidien } from '../etat.js';

const PHASES = ['Hors programme', 'Phase 1 · Intégrer le geste', 'Phase 2 · Répétition', 'Phase 3 · Grand rayon', 'Phase 4 · Affûtage'];

export function html(ctx) {
  const jour = ctx.aujourdhui();
  const { etat } = ctx;
  const s = seanceProposee(etat, jour);
  const completes = etat.seances.filter((x) => x.statut === 'complete').length;
  const q = quotidienDu(etat, jour);
  return `
    <section class="bandeau">
      <p class="compteur"><strong data-test="jours-ctt">J-${esc(diffJours(jour, etat.dates.ctt))}</strong> avant le CTT</p>
      <p>${esc(PHASES[s.phase])} · pente : ${esc(PALIERS[etat.palier - 1])}</p>
      <p class="petit">${esc(completes)} séance(s) faite(s) · <span data-test="nb-preuves">${esc(etat.preuves.length)}</span> preuve(s)</p>
    </section>
    ${carteEnCours(ctx)}
    ${carteSeance(ctx, s)}
    <section class="carte">
      <h2>Avant de chausser</h2>
      <p>Respiration et formule-clé, debout, à l'arrêt.</p>
      <a class="bouton secondaire" href="#/seance/capsule">Écouter la capsule</a>
    </section>
    <section class="carte">
      <h2>Choisir une autre séance</h2>
      <select id="choix-coeur" aria-label="Choisir une séance">${ctx.coeurs.map((c) => `<option value="${esc(c.coeur)}">${esc(c.coeur)}. ${esc(c.titre)}</option>`).join('')}</select>
      <button class="bouton secondaire" id="aller-choix">Ouvrir</button>
    </section>
    <section class="carte">
      <h2>Ma routine du jour</h2>
      <label class="case"><input type="checkbox" id="q-mobilite"${q.mobilite ? ' checked' : ''}> Mobilité faite</label>
      <label class="case"><input type="checkbox" id="q-respiration"${q.respiration ? ' checked' : ''}> Respiration faite</label>
      <label>Sommeil de la nuit (heures) <input type="number" id="q-sommeil" min="0" max="14" step="0.5" value="${esc(q.sommeil)}"></label>
    </section>`;
}

function carteEnCours(ctx) {
  const enCours = lireEnCours(ctx.store);
  if (!enCours) return '';
  const lecture = ctx.lectureActive && enCours.etape === 'lecture';
  return `
    <section class="carte forte" data-test="seance-en-cours">
      <h2>${lecture ? 'Séance en cours' : 'Séance à noter'}</h2>
      <a class="bouton" href="#/seance/notes">${lecture ? 'Revenir à la séance' : 'Noter la séance'}</a>
    </section>`;
}

function carteSeance(ctx, s) {
  if (s.phase === 0) return `<section class="carte"><h2>Hors programme</h2><p>Vérifie tes dates dans les réglages.</p></section>`;
  if (s.course) return `<section class="carte forte"><h2>Jour de course</h2><p>Pas de séance aujourd'hui. Écoute la capsule avant de chausser, et fais-toi confiance.</p></section>`;
  if (s.libre) return `<section class="carte"><h2>Jour libre</h2><p>Repos, ou une séance de ton choix ci-dessous.</p></section>`;
  const titre = ctx.coeurs.find((c) => c.coeur === s.coeur)?.titre ?? '';
  const dispo = ctx.catalogue.find((x) => x.fichier === s.fichier);
  return `
    <section class="carte forte">
      <h2>Séance du jour</h2>
      <p class="titre-seance" data-test="titre-seance">${esc(s.coeur)}. ${esc(titre)}</p>
      ${s.palier ? `<p>Pente : ${esc(PALIERS[s.palier - 1])}</p>` : ''}
      ${dispo
        ? `<p class="petit">${esc(Math.round(dispo.duree / 60))} min</p><a class="bouton" href="#/seance/${esc(s.coeur)}">Écouter</a>`
        : `<p class="avertissement" data-test="indisponible">Cette séance n'est pas encore disponible.</p>`}
    </section>`;
}

export function brancher(racine, ctx) {
  const jour = ctx.aujourdhui();
  const maj = (champs) => ctx.maj(enregistrerQuotidien(ctx.etat, jour, champs));
  racine.querySelector('#aller-choix').addEventListener('click', () => {
    ctx.aller(`#/seance/${racine.querySelector('#choix-coeur').value}`);
  });
  racine.querySelector('#q-mobilite').addEventListener('change', (e) => maj({ mobilite: e.target.checked }));
  racine.querySelector('#q-respiration').addEventListener('change', (e) => maj({ respiration: e.target.checked }));
  racine.querySelector('#q-sommeil').addEventListener('change', (e) => {
    const v = e.target.value === '' ? null : Number(e.target.value);
    maj({ sommeil: Number.isFinite(v) ? v : null });
  });
}
