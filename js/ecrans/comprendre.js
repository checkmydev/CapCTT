// Comprendre : le schéma du virage et les 14 fiches, avec « explique-le avec tes mots ».
import { esc, dateFr } from '../vue.js';
import { ficheDe } from '../contenu.js';
import { virageVuDeDessus, illustrationDeFiche } from '../illustrations.js';
import { ajouterExplication, explicationsDe, horodatageLocal } from '../etat.js';

const NB_COEURS = 14;

// Phase du schéma affichée (retenue le temps de la visite, pour la retrouver en revenant d'une fiche).
let phaseChoisie = 0;

const titreCoeur = (ctx, n) => ctx.coeurs.find((c) => c.coeur === n)?.titre ?? `Fiche ${n}`;

export function html(ctx, param) {
  if (param === undefined || param === '') return vueSommaire(ctx);
  return vueFiche(ctx, Number(param));
}

/* ---------- Sommaire : schéma du virage + liste des fiches ---------- */

function vueSommaire(ctx) {
  return `
    <section class="carte forte">
      <h2>Comprendre mon geste</h2>
      <p>D'abord comprendre, puis intégrer en séance, puis produire sur la neige.</p>
    </section>
    ${carteVirage(ctx.virage)}
    ${carteFiches(ctx)}`;
}

function carteVirage(virage) {
  if (!virage) return '';
  const choisie = Math.min(phaseChoisie, virage.phases.length - 1);
  const onglets = virage.phases.map((p, i) => `
        <button type="button" role="tab" class="onglet" id="onglet-phase-${esc(i)}" data-phase="${esc(i)}"
          aria-selected="${i === choisie ? 'true' : 'false'}" aria-controls="panneau-phase"
          tabindex="${i === choisie ? '0' : '-1'}">${esc(p.nom)}</button>`).join('');
  return `
    <section class="carte" data-test="schema">
      <h2>Le virage, phase par phase</h2>
      <div id="illustration-virage">${virageVuDeDessus(virage.phases[choisie].id)}</div>
      <div class="onglets" role="tablist" aria-label="Phases du virage">${onglets}
      </div>
      <div class="panneau" id="panneau-phase" role="tabpanel" tabindex="0" aria-labelledby="onglet-phase-${esc(choisie)}">
        ${panneauPhase(virage, choisie)}
      </div>
      ${virage.note ? `<p class="petit" data-test="note-virage">${esc(virage.note)}</p>` : ''}
    </section>`;
}

function panneauPhase(virage, index) {
  const phase = virage.phases[index];
  const lignes = virage.dimensions
    .filter((d) => virage.cases[phase.id]?.[d.id])
    .map((d) => `<div><dt>${esc(d.nom)}</dt><dd>${esc(virage.cases[phase.id][d.id])}</dd></div>`)
    .join('');
  return `
        ${phase.resume ? `<p class="resume">${esc(phase.resume)}</p>` : ''}
        ${lignes ? `<dl class="dimensions">${lignes}</dl>` : ''}`;
}

function carteFiches(ctx) {
  const fiches = [];
  for (let n = 1; n <= NB_COEURS; n++) if (ficheDe(ctx.fiches, n)) fiches.push(n);
  if (!fiches.length) {
    return `
    <section class="carte" data-test="fiches-absentes">
      <h2>Les fiches</h2>
      <p>Les fiches ne sont pas encore disponibles. Tes séances, elles, fonctionnent normalement.</p>
      <a class="bouton secondaire" href="#/accueil">Retour</a>
    </section>`;
  }
  const lignes = fiches.map((n) => {
    const expliquee = explicationsDe(ctx.etat, n).length > 0;
    return `
        <li><a href="#/comprendre/${esc(n)}">
          <span class="numero">${esc(n)}</span>
          <span class="titre">${esc(titreCoeur(ctx, n))}</span>
          ${expliquee ? `<span class="marque" data-test="expliquee">expliquée</span>` : ''}
        </a></li>`;
  }).join('');
  return `
    <section class="carte">
      <h2>Les ${esc(fiches.length)} fiches</h2>
      <p class="petit">Lis, puis explique avec tes mots : c'est comme ça que la théorie devient la tienne.</p>
      <ul class="fiches" data-test="fiches">${lignes}
      </ul>
    </section>`;
}

/* ---------- Une fiche ---------- */

const liste = (elements) => `<ul class="points">${elements.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function vueFiche(ctx, n) {
  const valide = Number.isInteger(n) && n >= 1 && n <= NB_COEURS;
  const fiche = valide ? ficheDe(ctx.fiches, n) : null;
  if (!fiche) {
    return `
    <section class="carte" data-test="fiche-absente">
      <h2>${valide ? `${esc(n)}. ${esc(titreCoeur(ctx, n))}` : 'Fiche inconnue'}</h2>
      <p>${valide ? "Cette fiche n'est pas encore disponible." : "Cette fiche n'existe pas."}</p>
      ${valide ? `<a class="bouton" data-test="ecouter" href="#/seance/${esc(n)}">Écouter la séance</a>` : ''}
      <a class="bouton secondaire" href="#/comprendre">Toutes les fiches</a>
    </section>`;
  }
  const theme = ctx.coeurs.find((c) => c.coeur === n)?.theme;
  return `
    <section class="carte forte">
      <h2 data-test="titre-fiche">${esc(n)}. ${esc(titreCoeur(ctx, n))}</h2>
      ${theme ? `<p class="petit">${esc(theme)}</p>` : ''}
    </section>
    ${illustrationDeFiche(n)}
    ${fiche.principe.length ? `<section class="carte"><h2>L'essentiel</h2>${liste(fiche.principe)}</section>` : ''}
    ${fiche.erreurs.length ? `<section class="carte"><h2>Erreurs typiques</h2>${liste(fiche.erreurs)}</section>` : ''}
    ${fiche.limites.length ? `<section class="carte"><h2>Limites</h2>${liste(fiche.limites)}</section>` : ''}
    <section class="carte forte">
      <h2>Explique-le avec tes mots</h2>
      <label for="explication">${esc(fiche.question || 'Explique ce geste comme si tu le racontais à un autre skieur.')}</label>
      <textarea id="explication" rows="4"></textarea>
      <p class="petit">Personne ne corrige ta réponse : écris-la, puis compare-la toi-même à la réponse de référence. C'est le fait de reformuler qui t'aide à retenir.</p>
      <p class="erreur" id="erreur" role="alert"></p>
      <button class="bouton" id="comparer" type="button">Voir la réponse de référence</button>
      <div id="bloc-reference" aria-live="polite"></div>
    </section>
    <section class="carte">
      <h2>Tes explications</h2>
      <div id="historique">${historique(ctx, n)}</div>
    </section>
    <a class="bouton" data-test="ecouter" href="#/seance/${esc(n)}">Écouter la séance</a>
    <a class="bouton secondaire" href="#/comprendre">Toutes les fiches</a>`;
}

function quand(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date) ? dateFr(date.slice(0, 10)) : '';
}

function historique(ctx, n) {
  const explications = explicationsDe(ctx.etat, n);
  if (!explications.length) return `<p class="petit">Pas encore d'explication pour cette fiche.</p>`;
  return `<ul class="explications" data-test="historique">${explications
    .map((x) => `<li><span class="petit">${esc(quand(x.date))}</span><br>${esc(x.texte)}</li>`).join('')}</ul>`;
}

export function brancher(racine, ctx, param) {
  if (param === undefined || param === '') brancherSchema(racine, ctx);
  else brancherFiche(racine, ctx, Number(param));
}

function brancherSchema(racine, ctx) {
  const onglets = [...racine.querySelectorAll('[role=tab]')];
  const panneau = racine.querySelector('#panneau-phase');
  const illustration = racine.querySelector('#illustration-virage');
  if (!onglets.length || !panneau) return;
  const choisir = (index, focus) => {
    phaseChoisie = index;
    onglets.forEach((o, i) => {
      o.setAttribute('aria-selected', i === index ? 'true' : 'false');
      o.setAttribute('tabindex', i === index ? '0' : '-1');
    });
    panneau.setAttribute('aria-labelledby', onglets[index].id);
    panneau.innerHTML = panneauPhase(ctx.virage, index);
    if (illustration) illustration.innerHTML = virageVuDeDessus(ctx.virage.phases[index].id);
    if (focus) onglets[index].focus();
  };
  onglets.forEach((onglet, i) => {
    onglet.addEventListener('click', () => choisir(i, false));
    onglet.addEventListener('keydown', (e) => {
      const n = onglets.length;
      const cible = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (cible === undefined) return;
      e.preventDefault();
      choisir(cible, true);
    });
  });
}

function brancherFiche(racine, ctx, n) {
  const bouton = racine.querySelector('#comparer');
  if (!bouton) return;
  const fiche = ficheDe(ctx.fiches, n);
  bouton.addEventListener('click', () => {
    const erreur = racine.querySelector('#erreur');
    const texte = racine.querySelector('#explication').value.trim();
    if (!texte) {
      erreur.textContent = "Écris d'abord ton explication : la réponse de référence vient après.";
      return;
    }
    erreur.textContent = '';
    // un même texte comparé deux fois de suite n'est enregistré qu'une fois
    if (explicationsDe(ctx.etat, n)[0]?.texte !== texte) {
      if (!ctx.maj(ajouterExplication(ctx.etat, n, texte, horodatageLocal()))) {
        erreur.textContent = "Ton explication n'a pas pu être enregistrée (stockage plein ou bloqué).";
        ctx.message = null;
      }
    }
    racine.querySelector('#bloc-reference').innerHTML = `
      <h3>Réponse de référence</h3>
      <p class="reference" data-test="reference">${esc(fiche.reference || 'Pas de réponse de référence pour cette fiche.')}</p>
      <p class="petit">Compare avec ce que tu as écrit : qu'est-ce qui manque, qu'est-ce qui est déjà juste ?</p>`;
    racine.querySelector('#historique').innerHTML = historique(ctx, n);
  });
}
