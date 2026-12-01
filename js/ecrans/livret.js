// Livret : les appréciations hebdomadaires de l'école de ski, leur synthèse et leur évolution.
import { esc, dateCourte, valeurEchelle } from '../vue.js';
import {
  NIVEAUX, FONDAMENTAUX, LIMITES_LIVRET, semaineParDefaut, enregistrerLivret, retirerLivret, livretDe,
  livretsTries, evolution, syntheseLivret,
} from '../etat.js';

const TENDANCES = { mieux: ['↗', 'mieux'], stable: ['→', 'stable'], 'moins bien': ['↘', 'moins bien'] };
const VIDE = "Chaque semaine, recopie ici ton livret : ton évolution s'affichera au fil des semaines. Ton livret reste sur ton téléphone.";
const BIENVEILLANCE = 'Un geste se construit sur des semaines. Sois exigeant, pas dur avec toi-même.';

const fondamental = (id) => FONDAMENTAUX.find((f) => f.id === id);
const periode = (l) => (l.debut === l.fin ? dateCourte(l.debut) : `${dateCourte(l.debut)} – ${dateCourte(l.fin)}`);

export function html(ctx, param) {
  if (param === undefined || param === '') return vueListe(ctx);
  if (param === 'nouveau') return vueFormulaire(ctx, null);
  const livret = livretDe(ctx.etat, param);
  if (!livret) {
    return `
    <section class="carte">
      <h2>Livret introuvable</h2>
      <p>Ce livret n'existe plus.</p>
      <a class="bouton secondaire" href="#/livret">Retour au livret</a>
    </section>`;
  }
  return vueFormulaire(ctx, livret);
}

// Lien vers la fiche et la séance qui travaillent le fondamental prioritaire.
function liensPriorite(ctx, id) {
  const n = fondamental(id).fiches[0];
  const titre = ctx.coeurs.find((c) => c.coeur === n)?.titre;
  return `
      <p class="petit">Fiche ${esc(n)}${titre ? ` : ${esc(titre)}` : ''}</p>
      <p class="liens-priorite">
        <a href="#/comprendre/${esc(n)}" data-test="priorite-fiche">Lire la fiche</a>
        <a href="#/seance/${esc(n)}" data-test="priorite-seance">Écouter la séance</a>
      </p>`;
}

/** Carte de l'accueil : la priorité du dernier livret (rien tant qu'aucun livret n'est saisi). */
export function cartePriorite(ctx) {
  const s = syntheseLivret(ctx.etat);
  if (!s) return '';
  return `
    <section class="carte" data-test="priorite-accueil">
      <h2>Priorité de la semaine : ${esc(fondamental(s.priorite).article)}</h2>
      ${liensPriorite(ctx, s.priorite)}
    </section>`;
}

function tendance(t) {
  if (!t) return '';
  const [fleche, mot] = TENDANCES[t];
  return ` <span class="tendance" data-test="tendance"><span aria-hidden="true">${esc(fleche)}</span> ${esc(mot)}</span>`;
}

function listeFondamentaux(ids, livret, s, test, vide) {
  if (!ids.length) return `<p class="petit" data-test="${esc(test)}">${esc(vide)}</p>`;
  return `<ul class="appreciations" data-test="${esc(test)}">${ids.map((id) => `
        <li><strong>${esc(fondamental(id).nom)}</strong> : ${esc(NIVEAUX[livret.fondamentaux[id].niveau])}${tendance(s.tendances[id])}</li>`).join('')}
      </ul>`;
}

function carteSynthese(ctx, livret) {
  const s = syntheseLivret(ctx.etat);
  const t = Object.values(s.tendances);
  const progresse = t.includes('mieux') && !t.includes('moins bien');
  return `
    <section class="carte forte" data-test="synthese">
      <h2>Mon livret</h2>
      <p class="petit">Dernier livret : ${esc(periode(livret))}${livret.lieu ? ` · ${esc(livret.lieu)}` : ''}</p>
      <h3>Points forts</h3>
      ${listeFondamentaux(s.pointsForts, livret, s, 'points-forts', 'Pas encore cette semaine : ça viendra.')}
      <h3>À travailler</h3>
      ${listeFondamentaux(s.aTravailler, livret, s, 'a-travailler', 'Rien en dessous de « Plutôt bien respecté » cette semaine.')}
      ${livret.motCoach ? `<p class="mot-coach"><span>Le mot du coach</span>${esc(livret.motCoach)}</p>` : ''}
      <div class="encart" data-test="priorite">
        <h3>Priorité de la semaine : ${esc(fondamental(s.priorite).article)}</h3>
        ${liensPriorite(ctx, s.priorite)}
      </div>
      ${t[0] !== null && !progresse ? `<p class="bienveillance" data-test="bienveillance">${esc(BIENVEILLANCE)}</p>` : ''}
      <a class="bouton" href="#/livret/nouveau">Ajouter un livret</a>
    </section>`;
}

function pastille(niveau, texte) {
  return `<span class="pastille niveau-${esc(niveau)}" aria-hidden="true">${esc(niveau)}</span><span class="visuellement-cache">${esc(texte)}</span>`;
}

function carteEvolution(ctx) {
  const ev = evolution(ctx.etat);
  const lignes = FONDAMENTAUX.map((f) => `
      <div class="evolution-ligne">
        <h3 id="evo-${esc(f.id)}">${esc(f.nom)}</h3>
        <ol class="pastilles" aria-labelledby="evo-${esc(f.id)}" data-test="evolution-${esc(f.id)}">${ev[f.id].map((p) => {
    const texte = `semaine du ${dateCourte(p.debut)} : ${NIVEAUX[p.niveau]}`;
    return `<li title="${esc(texte)}">${pastille(p.niveau, texte)}</li>`;
  }).join('')}</ol>
      </div>`).join('');
  const un = ctx.etat.livrets.length === 1;
  return `
    <section class="carte" data-test="evolution">
      <h2>Mon évolution</h2>
      <p class="petit">Une pastille par semaine, de la plus ancienne à la plus récente.${un ? " Ton évolution apparaîtra dès ton deuxième livret." : ''}</p>
      ${lignes}
      <ul class="legende-niveaux" aria-label="Légende">${NIVEAUX.map((nom, n) => `
        <li><span class="pastille niveau-${esc(n)}" aria-hidden="true">${esc(n)}</span> ${esc(nom)}</li>`).join('')}
      </ul>
    </section>`;
}

function extrait(texte, n = 90) {
  return texte.length > n ? `${texte.slice(0, n).trimEnd()}…` : texte;
}

function carteListe(ctx) {
  return `
    <section class="carte">
      <h2>Mes livrets</h2>
      <ul class="livrets" data-test="liste-livrets">${livretsTries(ctx.etat).map((l) => `
        <li>
          <a href="#/livret/${esc(l.id)}" data-test="livret">
            <span class="periode">${esc(periode(l))}</span>
            <span class="niveaux-livret">${FONDAMENTAUX.map((f) => {
    const n = l.fondamentaux[f.id].niveau;
    return `<span>${pastille(n, `${f.nom} : ${NIVEAUX[n]}`)} <span aria-hidden="true">${esc(f.nom)}</span></span>`;
  }).join('')}</span>
            ${l.motCoach ? `<span class="petit extrait">« ${esc(extrait(l.motCoach))} »</span>` : ''}
          </a>
          <button class="lien" type="button" data-supprimer="${esc(l.id)}" aria-label="${esc(`Supprimer le livret du ${periode(l)}`)}">Supprimer</button>
        </li>`).join('')}
      </ul>
    </section>`;
}

function vueListe(ctx) {
  const [dernier] = livretsTries(ctx.etat);
  if (!dernier) {
    return `
    <section class="carte forte" data-test="livret-vide">
      <h2>Mon livret</h2>
      <p>${esc(VIDE)}</p>
      <a class="bouton" href="#/livret/nouveau">Recopier mon livret</a>
    </section>`;
  }
  return carteSynthese(ctx, dernier) + carteEvolution(ctx) + carteListe(ctx);
}

function vueFormulaire(ctx, livret) {
  const l = livret ?? { ...semaineParDefaut(ctx.aujourdhui()), lieu: '', fondamentaux: {}, motCoach: '', ressenti: '' };
  const fondamentaux = FONDAMENTAUX.map((f) => {
    const valeur = l.fondamentaux[f.id];
    return `
      <h3 id="q-${esc(f.id)}">${esc(f.nom)}</h3>
      <div class="echelle choix niveaux" role="radiogroup" aria-labelledby="q-${esc(f.id)}">
        ${NIVEAUX.map((nom, n) => `<label><input type="radio" name="niveau-${esc(f.id)}" value="${esc(n)}"${valeur?.niveau === n ? ' checked' : ''}><span>${esc(nom)}</span></label>`).join('')}
      </div>
      <label>Commentaire du coach sur ${esc(f.article)} <span class="petit">(facultatif)</span>
        <textarea id="com-${esc(f.id)}" rows="2" maxlength="${esc(LIMITES_LIVRET.commentaire)}">${esc(valeur?.commentaire)}</textarea>
      </label>`;
  }).join('');
  return `
    <section class="carte forte">
      <h2>${livret ? 'Modifier mon livret' : 'Recopier mon livret'}</h2>
      <p class="petit">Recopie ce que ton coach a écrit cette semaine. Tu pourras le corriger plus tard.</p>
      <div class="dates-livret">
        <label>Du <input type="date" id="l-debut" value="${esc(l.debut)}"></label>
        <label>Au <input type="date" id="l-fin" value="${esc(l.fin)}"></label>
      </div>
      <label>Lieu <span class="petit">(facultatif)</span>
        <input type="text" id="l-lieu" maxlength="${esc(LIMITES_LIVRET.lieu)}" autocomplete="off" value="${esc(l.lieu)}">
      </label>
    </section>
    <section class="carte">
      <h2>Les trois fondamentaux</h2>
      ${fondamentaux}
    </section>
    <section class="carte">
      <label>Le mot du coach
        <textarea id="l-mot" rows="3" maxlength="${esc(LIMITES_LIVRET.motCoach)}">${esc(l.motCoach)}</textarea>
      </label>
      <label>Mon ressenti <span class="petit">(facultatif : ce que toi, tu as senti cette semaine)</span>
        <textarea id="l-ressenti" rows="3" maxlength="${esc(LIMITES_LIVRET.ressenti)}">${esc(l.ressenti)}</textarea>
      </label>
      <p class="erreur" id="erreur" role="alert"></p>
      <button class="bouton" id="enregistrer-livret" type="button">Enregistrer mon livret</button>
      <a class="bouton secondaire" href="#/livret">Annuler</a>
      ${livret ? `<button class="lien" id="supprimer-livret" type="button">Supprimer ce livret</button>` : ''}
    </section>`;
}

// Suppression après confirmation ; renvoie vrai si le livret a été retiré.
function supprimer(ctx, id) {
  if (!confirm('Supprimer ce livret ? Il sera effacé de ton téléphone.')) return false;
  if (ctx.maj(retirerLivret(ctx.etat, id))) ctx.message = 'Livret supprimé.';
  return true;
}

export function brancher(racine, ctx, param) {
  if (param === undefined || param === '') {
    racine.querySelector('[data-test=liste-livrets]')?.addEventListener('click', (e) => {
      const bouton = e.target.closest('[data-supprimer]');
      if (bouton && supprimer(ctx, bouton.dataset.supprimer)) ctx.rendre();
    });
    return;
  }
  const livret = param === 'nouveau' ? null : livretDe(ctx.etat, param);
  if (param !== 'nouveau' && !livret) return;
  const valeur = (id) => racine.querySelector(`#${id}`).value;

  racine.querySelector('#enregistrer-livret').addEventListener('click', () => {
    const fondamentaux = Object.fromEntries(FONDAMENTAUX.map((f) => [
      f.id, { niveau: valeurEchelle(racine, `niveau-${f.id}`), commentaire: valeur(`com-${f.id}`) },
    ]));
    const saisie = {
      debut: valeur('l-debut'), fin: valeur('l-fin'), lieu: valeur('l-lieu'), fondamentaux,
      motCoach: valeur('l-mot'), ressenti: valeur('l-ressenti'),
    };
    if (livret) saisie.id = livret.id;
    const { etat, erreurs } = enregistrerLivret(ctx.etat, saisie);
    if (erreurs.length) {
      racine.querySelector('#erreur').textContent = erreurs.join(' · ');
      return;
    }
    if (ctx.maj(etat)) ctx.message = 'Livret enregistré.';
    ctx.aller('#/livret');
  });

  racine.querySelector('#supprimer-livret')?.addEventListener('click', () => {
    if (supprimer(ctx, livret.id)) ctx.aller('#/livret');
  });
}
