import { esc } from '../vue.js';
import { lireEnCours } from '../lecteur.js';
import { PALIERS, diffJours } from '../programme.js';
import {
  seanceProposee, quotidienDu, enregistrerQuotidien, themeDuJour, educatifsPersoDe, bilanNeigeDu,
} from '../etat.js';
import { ficheDe, premierePhrase } from '../contenu.js';
import { cartePriorite } from './livret.js';

const PHASES = ['Hors programme', 'Phase 1 · Intégrer le geste', 'Phase 2 · Répétition', 'Phase 3 · Grand rayon', 'Phase 4 · Affûtage'];

export function html(ctx) {
  const jour = ctx.aujourdhui();
  const { etat } = ctx;
  const s = seanceProposee(etat, jour);
  const completes = etat.seances.filter((x) => x.statut === 'complete').length;
  return `
    <section class="bandeau progression" data-test="progression">
      <h2>Ce que tu as déjà accompli</h2>
      <ul class="acquis">
        <li><strong data-test="nb-seances">${esc(completes)}</strong> <span>${completes > 1 ? 'séances complètes' : 'séance complète'}</span></li>
        <li><strong class="mot" data-test="palier-atteint">Palier ${esc(etat.palier)}</strong> <span>${esc(PALIERS[etat.palier - 1])}</span></li>
        <li><strong data-test="nb-preuves">${esc(etat.preuves.length)}</strong> <span>${etat.preuves.length > 1 ? 'preuves' : 'preuve'}</span></li>
      </ul>
      <p class="petit echeance" data-test="echeance"><span data-test="jours-ctt">J-${esc(diffJours(jour, etat.dates.ctt))}</span> avant le CTT · ${esc(PHASES[s.phase])}</p>
    </section>
    ${carteInstaller(ctx)}
    ${carteEnCours(ctx)}
    ${carteSeance(ctx, s)}
    ${cartePriorite(ctx)}
    ${carteNeige(ctx, jour)}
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
    ${carteRoutine(ctx, jour)}`;
}

// Affichée seulement si l'option « Suivre ma routine du jour » est activée dans les réglages.
function carteRoutine(ctx, jour) {
  if (!ctx.routineActive?.()) return '';
  const q = quotidienDu(ctx.etat, jour);
  return `
    <section class="carte" data-test="routine">
      <h2>Ma routine du jour</h2>
      <label class="case"><input type="checkbox" id="q-mobilite"${q.mobilite ? ' checked' : ''}> Mobilité faite</label>
      <label class="case"><input type="checkbox" id="q-respiration"${q.respiration ? ' checked' : ''}> Respiration faite</label>
      <label>Sommeil de la nuit (heures) <input type="number" id="q-sommeil" min="0" max="14" step="0.5" value="${esc(q.sommeil)}"></label>
    </section>`;
}

function carteInstaller(ctx) {
  const mode = ctx.modeInstallation?.() ?? 'aucun';
  if (mode === 'aucun') return '';
  const intro = `
      <h2>${esc('Installe Cap CTT sur ton téléphone')}</h2>
      <p>${esc("Elle s'ouvrira comme une vraie application, même sans réseau, et tes données seront mieux protégées.")}</p>`;
  const plusTard = `<button class="lien" id="installer-plus-tard" type="button">${esc('Plus tard')}</button>`;
  if (mode === 'android') {
    return `
    <section class="carte forte" data-test="installer">${intro}
      <button class="bouton" id="installer" type="button">${esc('Installer')}</button>
      ${plusTard}
    </section>`;
  }
  return `
    <section class="carte forte" data-test="installer">${intro}
      <ol class="etapes">
        <li>${esc('Touche le bouton Partager (icône carré avec une flèche vers le haut, en bas de Safari).')}</li>
        <li>${esc("Choisis « Sur l'écran d'accueil ».")}</li>
        <li>${esc('Touche « Ajouter ».')}</li>
      </ol>
      <p class="petit">${esc("Sur iPhone, c'est indispensable pour ne pas perdre tes données.")}</p>
      ${plusTard}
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
      ${encartFiche(ctx, s.coeur)}
      ${dispo
        ? `<p class="petit">${esc(Math.round(dispo.duree / 60))} min</p><a class="bouton" href="#/seance/${esc(s.coeur)}">Écouter</a>`
        : `<p class="avertissement" data-test="indisponible">Cette séance n'est pas encore disponible.</p>`}
    </section>`;
}

// Produire : une seule consigne et quelques éducatifs pour la journée de ski.
function carteNeige(ctx, jour) {
  const theme = themeDuJour(ctx.etat, jour);
  const fiche = ficheDe(ctx.fiches, theme);
  const titre = ctx.coeurs.find((c) => c.coeur === theme)?.titre;
  const educatifs = [
    ...(fiche?.educatifs ?? []).map((texte) => `<li>${esc(texte)}</li>`),
    ...educatifsPersoDe(ctx.etat, theme).map((texte) => `<li class="perso">${esc(texte)} <span class="petit">(à moi)</span></li>`),
  ];
  return `
    <section class="carte" data-test="neige">
      <h2>Aujourd'hui sur la neige</h2>
      <p class="petit">Thème ${esc(theme)}${titre ? ` : ${esc(titre)}` : ''}</p>
      ${fiche?.intention ? `<p class="consigne" data-test="consigne"><span>Une seule consigne :</span> ${esc(fiche.intention)}</p>` : ''}
      ${educatifs.length ? `<ul class="points" data-test="educatifs">${educatifs.join('')}</ul>` : ''}
      <p class="petit">Choisis la pente avec ton entraîneur.</p>
      ${bilanNeigeDu(ctx.etat, jour) ? `<p class="petit" data-test="bilan-fait">Bilan du jour enregistré. Tu peux le refaire.</p>` : ''}
      <a class="bouton secondaire" href="#/neige">Faire le bilan de ma journée de ski</a>
    </section>`;
}

// Comprendre d'abord : l'idée centrale de la fiche du jour, avant d'écouter la séance.
function encartFiche(ctx, coeur) {
  const fiche = ficheDe(ctx.fiches, coeur);
  if (!fiche) return '';
  const phrase = premierePhrase(fiche.principe[0]);
  return `
      <div class="encart" data-test="a-comprendre">
        <h3>À comprendre avant d'écouter</h3>
        ${phrase ? `<p>${esc(phrase)}</p>` : ''}
        <a data-test="fiche-du-jour" href="#/comprendre/${esc(coeur)}">Lire la fiche</a>
      </div>`;
}

export function brancher(racine, ctx) {
  const jour = ctx.aujourdhui();
  const maj = (champs) => ctx.maj(enregistrerQuotidien(ctx.etat, jour, champs));
  racine.querySelector('#installer')?.addEventListener('click', async () => {
    const invitation = ctx.invitationInstallation;
    if (!invitation) return;
    ctx.invitationInstallation = null; // un événement ne sert qu'une fois
    try {
      await invitation.prompt();
      await invitation.userChoice;
    } catch { /* invitation refusée ou déjà utilisée */ }
    ctx.rendre();
  });
  racine.querySelector('#installer-plus-tard')?.addEventListener('click', () => ctx.masquerInstallation());
  racine.querySelector('#aller-choix').addEventListener('click', () => {
    ctx.aller(`#/seance/${racine.querySelector('#choix-coeur').value}`);
  });
  racine.querySelector('#q-mobilite')?.addEventListener('change', (e) => maj({ mobilite: e.target.checked }));
  racine.querySelector('#q-respiration')?.addEventListener('change', (e) => maj({ respiration: e.target.checked }));
  racine.querySelector('#q-sommeil')?.addEventListener('change', (e) => {
    const v = e.target.value === '' ? null : Number(e.target.value);
    maj({ sommeil: Number.isFinite(v) ? v : null });
  });
}
