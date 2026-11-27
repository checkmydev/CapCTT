import { esc, echelle, valeurEchelle } from '../vue.js';
import { PALIERS } from '../programme.js';
import { seanceChoisie, dernieresPreuves, enregistrerSeance, horodatageLocal } from '../etat.js';
import { lireEnCours, ecrireEnCours } from '../lecteur.js';
import { PRUDENCE } from './lancement.js';

const titre = (ctx, coeur) => ctx.coeurs.find((c) => c.coeur === coeur)?.titre ?? `Séance ${coeur}`;
const disponible = (ctx, fichier) => ctx.catalogue.some((s) => s.fichier === fichier);
const retour = `<a class="bouton secondaire" href="#/accueil">Retour</a>`;

function enLecture(ctx, enCours) {
  return Boolean(enCours && ctx.lectureActive && enCours.etape === 'lecture');
}

export function html(ctx, param) {
  if (param === 'capsule') return vueCapsule(ctx);
  const enCours = lireEnCours(ctx.store);
  if (enCours) return enLecture(ctx, enCours) ? vueLecture(ctx, enCours) : vueNotes(ctx, enCours);
  if (param === 'notes') return `<section class="carte"><p>Aucune séance en cours.</p>${retour}</section>`;
  const coeur = Number(param);
  if (!Number.isInteger(coeur) || coeur < 1 || coeur > 14) return `<section class="carte"><p>Séance inconnue.</p>${retour}</section>`;
  return vueAvant(ctx, coeur);
}

function vueCapsule(ctx) {
  return `
    <section class="carte forte">
      <h2>Capsule avant de chausser</h2>
      <p>Debout, à l'arrêt, avant ta première descente. Jamais en skiant ni sur une remontée.</p>
      ${disponible(ctx, 'capsule.mp3')
        ? `<audio controls src="audio/capsule.mp3" id="audio-capsule"></audio>`
        : `<p class="avertissement">Capsule indisponible pour l'instant.</p>`}
      ${retour}
    </section>`;
}

function vueAvant(ctx, coeur) {
  const s = seanceChoisie(ctx.etat, coeur, ctx.aujourdhui());
  const preuves = dernieresPreuves(ctx.etat);
  const listePreuves = preuves.length
    ? `<ul class="preuves">${preuves.map((p) => `<li>${esc(p.texte)}</li>`).join('')}</ul>
       <p class="petit">Garde-les en tête : la séance te demandera de revivre l'une d'elles.</p>`
    : `<p class="petit">Pas encore de preuve. Après ta prochaine journée de ski, note un moment où ça a marché.</p>`;
  const action = disponible(ctx, s.fichier)
    ? `<section class="carte">
         <h2>Ta tension, maintenant, dans cette pente imaginée</h2>
         ${echelle('peurAvant', 0, 10, null, 'aucune', 'maximale', 'Ta tension, maintenant, dans cette pente imaginée')}
         <p class="erreur" id="erreur" role="alert"></p>
         <button class="bouton" id="commencer">Commencer la séance</button>
       </section>`
    : `<section class="carte"><p class="avertissement" data-test="indisponible">Cette séance n'est pas encore disponible.</p>${retour}</section>`;
  return `
    <section class="carte forte">
      <h2 data-test="titre-seance">${esc(coeur)}. ${esc(titre(ctx, coeur))}</h2>
      ${s.palier ? `<p>Pente : ${esc(PALIERS[s.palier - 1])}</p>` : ''}
      <p class="petit">${esc(PRUDENCE)}</p>
    </section>
    <section class="carte"><h2>Tes preuves</h2>${listePreuves}</section>
    ${action}`;
}

function vueLecture(ctx, enCours) {
  return `
    <section class="carte forte">
      <h2>${esc(enCours.coeur)}. ${esc(titre(ctx, enCours.coeur))}</h2>
      <p>Installe-toi, ferme les yeux. Tu peux verrouiller ton téléphone : la séance continue.</p>
      <div class="souffle" aria-hidden="true"></div>
      <progress id="progression" max="1" value="0"></progress>
      <button class="bouton secondaire" id="arreter">Arrêter la séance</button>
    </section>`;
}

function vueNotes(ctx, enCours) {
  const partielle = enCours.statut !== 'complete';
  return `
    <section class="carte forte">
      <h2>Après la séance</h2>
      <p>${esc(enCours.coeur)}. ${esc(titre(ctx, enCours.coeur))}</p>
      ${partielle ? `<p class="avertissement" data-test="partielle">Séance interrompue : elle sera notée comme partielle et ne comptera pas pour ta progression de pente.</p>` : ''}
    </section>
    <section class="carte">
      <h3>Ta tension, maintenant, dans la pente imaginée</h3>${echelle('peurApres', 0, 10, null, 'aucune', 'maximale', 'Ta tension, maintenant, dans la pente imaginée')}
      <h3>Netteté de l'image mentale</h3>${echelle('image', 1, 5, null, 'floue', 'très nette', "Netteté de l'image mentale")}
      <h3>Ressenti du pied extérieur</h3>${echelle('piedExt', 1, 5, null, 'absent', 'très présent', 'Ressenti du pied extérieur')}
      <h3>Confiance</h3>${echelle('confiance', 1, 5, null, 'faible', 'totale', 'Confiance')}
      <label>Une note (facultatif) <textarea id="note" rows="3"></textarea></label>
      <p class="erreur" id="erreur" role="alert"></p>
      <button class="bouton" id="enregistrer">Enregistrer</button>
      <button class="bouton secondaire" id="abandonner">Abandonner cette séance</button>
    </section>`;
}

// Vide la source audio : les commandes de l'écran verrouillé ne doivent pas relancer la séance.
function viderAudio(ctx) {
  ctx.audio.pause();
  ctx.audio.removeAttribute('src');
  ctx.audio.load();
}

export function brancher(racine, ctx, param) {
  if (param === 'capsule') return;
  const enCours = lireEnCours(ctx.store);
  if (enLecture(ctx, enCours)) return brancherLecture(racine, ctx, enCours);
  if (enCours) return brancherNotes(racine, ctx, enCours);
  racine.querySelector('#commencer')?.addEventListener('click', () => commencer(racine, ctx, Number(param)));
}

function commencer(racine, ctx, coeur) {
  const peurAvant = valeurEchelle(racine, 'peurAvant');
  if (peurAvant === null) {
    racine.querySelector('#erreur').textContent = 'Note ta tension avant de commencer.';
    return;
  }
  const jour = ctx.aujourdhui();
  const s = seanceChoisie(ctx.etat, coeur, jour);
  ecrireEnCours(ctx.store, {
    coeur, palier: s.palier, induction: s.induction, fichier: s.fichier, jour,
    debut: horodatageLocal(), peurAvant, etape: 'lecture', statut: 'partielle',
  });
  ctx.lectureActive = true;
  ctx.audio.src = `audio/${s.fichier}`;
  try {
    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `${coeur}. ${titre(ctx, coeur)}`, artist: 'Cap CTT' });
    }
  } catch { /* écran verrouillé sans métadonnées : sans gravité */ }
  const echec = () => {
    if (!ctx.lectureActive) return;
    ctx.lectureActive = false;
    ecrireEnCours(ctx.store, null);
    viderAudio(ctx);
    ctx.message = "La lecture n'a pas pu démarrer : touche à nouveau Commencer.";
    ctx.rendre();
  };
  try {
    ctx.audio.play()?.catch(echec);
  } catch {
    echec();
  }
  ctx.rendre();
}

function brancherLecture(racine, ctx, enCours) {
  const barre = racine.querySelector('#progression');
  ctx.audio.ontimeupdate = () => {
    if (ctx.audio.duration) barre.value = ctx.audio.currentTime / ctx.audio.duration;
  };
  racine.querySelector('#arreter').addEventListener('click', () => {
    viderAudio(ctx);
    ctx.lectureActive = false;
    ecrireEnCours(ctx.store, { ...enCours, etape: 'notes', statut: 'partielle' });
    ctx.rendre();
  });
}

function brancherNotes(racine, ctx, enCours) {
  racine.querySelector('#abandonner').addEventListener('click', () => {
    if (!confirm("Abandonner cette séance sans l'enregistrer ?")) return;
    viderAudio(ctx);
    ecrireEnCours(ctx.store, null);
    ctx.remplacer('#/accueil');
  });
  racine.querySelector('#enregistrer').addEventListener('click', () => {
    const peurApres = valeurEchelle(racine, 'peurApres');
    if (peurApres === null) {
      racine.querySelector('#erreur').textContent = 'Note ta tension après la séance.';
      return;
    }
    const avant = ctx.etat.palier;
    viderAudio(ctx);
    const etat = enregistrerSeance(ctx.etat, {
      date: enCours.debut, jour: enCours.jour, coeur: enCours.coeur, palier: enCours.palier,
      induction: enCours.induction, fichier: enCours.fichier,
      statut: enCours.statut === 'complete' ? 'complete' : 'partielle',
      peurAvant: enCours.peurAvant, peurApres,
      image: valeurEchelle(racine, 'image'), piedExt: valeurEchelle(racine, 'piedExt'),
      confiance: valeurEchelle(racine, 'confiance'), note: racine.querySelector('#note').value.trim(),
    });
    const sauve = ctx.maj(etat);
    ctx.precharger?.();
    ecrireEnCours(ctx.store, null);
    if (sauve) {
      ctx.message = etat.palier > avant
        ? `Bravo : tu passes au palier ${etat.palier}, ${PALIERS[etat.palier - 1]}.`
        : 'Séance enregistrée.';
    }
    ctx.remplacer('#/accueil');
  });
}
