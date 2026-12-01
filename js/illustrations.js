// Illustrations techniques de l'onglet « Comprendre » : dessins schématiques originaux, en SVG en ligne.
// Fonctions pures : chacune renvoie une chaîne <figure class="illustration">…</figure>.
// Couleurs : currentColor et les variables CSS de l'app, pour suivre le thème clair ou sombre.

const ACCENT = 'var(--accent)';
const AUBE = 'var(--aube)';
const DOUX = 'var(--doux)';
const CIEL = 'var(--ciel)';
const SURFACE = 'var(--surface)';
const BORD = 'var(--bord)';
const ENCRE = 'currentColor';

const n = (v) => Math.round(v * 10) / 10;
const chemin = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join(' ');

/** Texte d'étiquette (13 unités au minimum : au moins 11 px quand le dessin fait 292 px de large). */
function texte(x, y, contenu, { ancre = 'start', graisse = 700, taille = 13, couleur = ENCRE, halo = true, opacite } = {}) {
  const contour = halo ? `;stroke:${SURFACE};stroke-width:3.5px;paint-order:stroke;stroke-linejoin:round` : '';
  return `<text x="${n(x)}" y="${n(y)}" font-size="${taille}" font-weight="${graisse}" text-anchor="${ancre}"`
    + `${opacite === undefined ? '' : ` opacity="${opacite}"`} style="fill:${couleur}${contour}">${contenu}</text>`;
}

/** Pointe de flèche ; la pointe dépasse la fin du trait de 0,7 × largeur × épaisseur du trait. */
function pointe(id, couleur, largeur = 5) {
  return `<marker id="${id}" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="${largeur}" markerHeight="${largeur}"`
    + ` orient="auto-start-reverse"><path d="M0 0.8 L9.4 5 L0 9.2 Z" style="fill:${couleur}"/></marker>`;
}

const trait = (d, couleur, epaisseur, plus = '') =>
  `<path d="${d}" fill="none" stroke-width="${epaisseur}" style="stroke:${couleur}" ${plus}/>`;

function figure({ id, classe = '', largeur = 320, hauteur, titre, description, legende, defs = '', corps, attributs = '' }) {
  return `<figure class="illustration${classe ? ` ${classe}` : ''}" data-illustration="${id}">`
    + `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largeur} ${hauteur}" width="100%" role="img"`
    + ` aria-labelledby="ill-${id}-titre ill-${id}-desc" fill="none" stroke-linecap="round" stroke-linejoin="round"${attributs}>`
    + `<title id="ill-${id}-titre">${titre}</title><desc id="ill-${id}-desc">${description}</desc>`
    + `<defs>${defs}</defs>${corps}</svg>`
    + `<figcaption>${legende}</figcaption></figure>`;
}

/* ---------- 1. Le ski et sa déformation ---------- */

// Demi-largeur du ski le long de sa longueur (0 = talon, 1 = spatule) : la taille de guêpe, exagérée.
const PROFIL_SKI = [[0, 9.5], [0.07, 12.5], [0.47, 8], [0.86, 15], [1, 1.5]];

function demiLargeur(t) {
  let i = 1;
  while (i < PROFIL_SKI.length - 1 && t > PROFIL_SKI[i][0]) i++;
  const [t0, l0] = PROFIL_SKI[i - 1];
  const [t1, l1] = PROFIL_SKI[i];
  const k = (1 - Math.cos((Math.PI * (t - t0)) / (t1 - t0))) / 2;
  return l0 + (l1 - l0) * k;
}

/** Les deux bords du ski : position(t) renvoie [x, y, nx, ny] (point de l'axe et normale unitaire). */
function bordsDuSki(position, echelle = 1) {
  const gauche = [];
  const droite = [];
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    const [x, y, nx, ny] = position(t);
    const l = demiLargeur(t) * echelle;
    gauche.push([x - nx * l, y - ny * l]);
    droite.push([x + nx * l, y + ny * l]);
  }
  return { gauche, droite };
}

export function skiDeformation() {
  // à gauche : le ski à plat, vu de dessus, spatule en haut
  const X = 38;
  const TALON = 246;
  const LONGUEUR = 208;
  const plat = bordsDuSki((t) => [X, TALON - LONGUEUR * t, 1, 0]);
  const yDe = (t) => TALON - LONGUEUR * t;
  const repere = (t, nom, qualite) => {
    const y = yDe(t);
    const bord = X + demiLargeur(t);
    return trait(`M${n(bord + 3)} ${n(y)} H70`, DOUX, 1.5)
      + `<circle cx="${n(bord + 3)}" cy="${n(y)}" r="2" style="fill:${DOUX}"/>`
      + texte(75, y + 1, nom, { graisse: 800 })
      + texte(75, y + 16, qualite, { graisse: 600, couleur: DOUX });
  };

  // à droite : le même ski sur la carre et cintré, sur un arc de cercle (centre à droite, hors du cadre)
  const CX = 418;
  const CY = 166;
  const R = 250;
  const A0 = -0.4;
  const A1 = 0.4;
  const surArc = (a, r = R) => [CX - r * Math.cos(a), CY - r * Math.sin(a)];
  const cintre = bordsDuSki((t) => {
    const a = A0 + (A1 - A0) * t;
    return [...surArc(a), Math.cos(a), Math.sin(a)];
  }, 0.55);
  const arc = (a0, a1) => {
    const points = [];
    for (let i = 0; i <= 16; i++) points.push(surArc(a0 + ((a1 - a0) * i) / 16));
    return chemin(points);
  };
  const patin = surArc(A0 + (A1 - A0) * 0.47);

  // loupe : le ski en coupe, incliné sur sa carre
  const LX = 266;
  const LY = 150;
  const LR = 44;
  const EX = 274;
  const EY = 172; // point de contact de la carre avec la neige
  const cos = Math.cos((50 * Math.PI) / 180);
  const sin = Math.sin((50 * Math.PI) / 180);
  const surSki = (le, ep) => [EX - le * cos + ep * sin, EY - le * sin - ep * cos];
  const pDebut = surSki(20, 41);
  const pFin = surSki(20, 19);

  const corps = `
    <path d="${chemin([...plat.gauche, ...plat.droite.reverse()])} Z" stroke-width="2" style="fill:${CIEL};stroke:${ENCRE}"/>
    <rect x="${X - 5}" y="${n(yDe(0.47) - 16)}" width="10" height="12" rx="2.5" style="fill:${DOUX}"/>
    <rect x="${X - 5}" y="${n(yDe(0.47) + 4)}" width="10" height="14" rx="2.5" style="fill:${DOUX}"/>
    ${repere(0.86, 'spatule', 'plus large')}
    ${repere(0.47, 'patin', 'plus étroit')}
    ${repere(0.07, 'talon', 'plus large')}
    ${texte(X, 276, 'à plat', { ancre: 'middle', graisse: 600, couleur: DOUX })}

    ${trait(arc(A1 + 0.03, 0.615), ACCENT, 2.5, 'stroke-dasharray="5 6" marker-end="url(#ill-ski-trace)"')}
    ${trait(arc(A0 - 0.075, A0 - 0.025), ACCENT, 2.5, 'stroke-dasharray="5 6"')}
    <path d="${chemin([...cintre.gauche, ...cintre.droite.slice().reverse()])} Z" stroke-width="2" style="fill:${CIEL};stroke:${ENCRE}"/>
    ${trait(chemin(cintre.droite.slice(2, 47)), ACCENT, 3)}
    ${texte(192, 30, 'trajectoire', { ancre: 'end', graisse: 700, couleur: ACCENT })}
    ${texte(192, 46, 'courbe', { ancre: 'end', graisse: 700, couleur: ACCENT })}

    <circle cx="${n(patin[0])}" cy="${n(patin[1])}" r="10" stroke-width="1.5" style="stroke:${DOUX}"/>
    ${trait(`M${n(patin[0] + 10)} ${n(patin[1] - 1)} L${LX - LR} ${LY}`, DOUX, 1.5)}
    <circle cx="${LX}" cy="${LY}" r="${LR}" stroke-width="1.5" style="fill:${SURFACE};stroke:${DOUX}"/>
    ${trait(`M${LX - 37} ${EY} H${LX + 37}`, DOUX, 2)}
    <rect x="-40" y="-8" width="40" height="8" rx="2" transform="translate(${EX} ${EY}) rotate(50)" stroke-width="2" style="fill:${CIEL};stroke:${ENCRE}"/>
    <circle cx="${EX}" cy="${EY}" r="3" style="fill:${ACCENT}"/>
    ${trait(`M${EX - 27} ${EY} A27 27 0 0 1 ${n(EX - 27 * Math.cos(0.72))} ${n(EY - 27 * Math.sin(0.72))}`, ACCENT, 2.5, 'marker-end="url(#ill-ski-angle)"')}
    ${trait(`M${n(pDebut[0])} ${n(pDebut[1])} L${n(pFin[0])} ${n(pFin[1])}`, AUBE, 5, 'marker-end="url(#ill-ski-pression)"')}
    ${texte(LX, 98, 'pression', { ancre: 'middle', graisse: 800 })}
    ${texte(LX, 212, 'angle de prise', { ancre: 'middle', graisse: 800 })}
    ${texte(LX, 228, 'de carre', { ancre: 'middle', graisse: 800 })}
    ${texte(312, 276, 'sur la carre, cintré', { ancre: 'end', graisse: 600, couleur: DOUX })}`;

  return figure({
    id: 'ski',
    hauteur: 286,
    titre: 'Le ski à plat, puis sur la carre et cintré',
    description: "À gauche, le ski vu de dessus : la spatule et le talon sont plus larges, le patin plus étroit. "
      + "À droite, le même ski sur la carre : l'angle de prise de carre et la pression le déforment, "
      + 'et sa courbure dessine une trajectoire courbe.',
    legende: "La déformation du ski vient de l'angle de prise de carre et de la pression.",
    defs: pointe('ill-ski-trace', ACCENT, 5) + pointe('ill-ski-angle', ACCENT, 4.5) + pointe('ill-ski-pression', AUBE, 3),
    corps,
  });
}

/* ---------- 2. Deux virages vus de dessus ---------- */

const PHASES = [
  { id: 'transition', nom: 'transition', couleur: DOUX, troncons: [[-0.1, 0.1], [0.9, 1.1], [1.9, 2.1]] },
  { id: 'entree', nom: 'entrée', couleur: AUBE, troncons: [[0.1, 0.45], [1.1, 1.45]] },
  { id: 'conduite', nom: 'conduite', couleur: ACCENT, troncons: [[0.45, 0.74], [1.45, 1.74]] },
  { id: 'sortie', nom: 'sortie', couleur: 'var(--info)', troncons: [[0.74, 0.9], [1.74, 1.9]] },
];

export function virageVuDeDessus(phaseActive) {
  const active = PHASES.some((p) => p.id === phaseActive) ? phaseActive : null;
  // la trace : une sinusoïde qui descend la pente (u = 0, 1, 2 : les transitions ; u = 0,5 et 1,5 : la ligne de pente)
  const AXE = 166;
  const AMPLITUDE = 58;
  const Y0 = 30;
  const PAS = 130;
  const trace = (u) => [AXE + AMPLITUDE * Math.sin(Math.PI * u), Y0 + PAS * u];
  const troncon = ([u0, u1]) => {
    const points = [];
    const nb = Math.max(2, Math.round((u1 - u0) / 0.02));
    for (let i = 0; i <= nb; i++) points.push(trace(u0 + ((u1 - u0) * i) / nb));
    return chemin(points);
  };

  const groupe = (p) => {
    const estActive = p.id === active;
    const epaisseur = !active ? 6 : estActive ? 9 : 5;
    const opacite = !active || estActive ? 1 : 0.45;
    const fin = p.id === 'transition' ? ' marker-end="url(#ill-virage-sens)"' : '';
    return `<g data-phase="${p.id}"${estActive ? ' data-actif="true"' : ''} opacity="${opacite}">`
      + p.troncons.map((t, i) => trait(troncon(t), p.couleur, epaisseur,
        `stroke-linecap="${estActive ? 'round' : 'butt'}"${i === p.troncons.length - 1 ? fin : ''}`)).join('')
      + '</g>';
  };
  // le tronçon actif est dessiné en dernier, par-dessus ses voisins
  const troncons = [...PHASES].sort((a, b) => (a.id === active) - (b.id === active)).map(groupe).join('');

  // étiquettes des phases, le long du second virage
  const POSITIONS = { transition: [186, 165], entree: [140, 204], conduite: [148, 246], sortie: [160, 277] };
  const etiquettes = PHASES.map((p) => {
    const [x, y] = POSITIONS[p.id];
    const estActive = p.id === active;
    const opacite = !active || estActive ? 1 : 0.7;
    return `<g opacity="${opacite}"><circle cx="${x}" cy="${y - 4.5}" r="5" style="fill:${p.couleur}"/>`
      + texte(x + 10, y, p.nom, { graisse: estActive ? 800 : 700, taille: estActive ? 14 : 13 }) + '</g>';
  }).join('');

  const lignePente = (x, y) => trait(`M${x} ${y - 40} V${y + 30}`, ENCRE, 1.6, 'stroke-dasharray="5 5" opacity="0.75" marker-end="url(#ill-virage-pente)"');
  const porte = (x, y) => `<rect x="${x}" y="${y}" width="15" height="6" rx="1.5" style="fill:${ENCRE}" opacity="0.8"/>`
    + `<circle cx="${x}" cy="${y + 3}" r="3.2" style="fill:${ENCRE}"/><circle cx="${x + 15}" cy="${y + 3}" r="3.2" style="fill:${ENCRE}"/>`;

  // repère : sur l'entrée du premier virage, la masse part vers l'intérieur
  const [rx, ry] = trace(0.24);
  const corps = `
    ${lignePente(AXE + AMPLITUDE, Y0 + PAS / 2)}
    ${lignePente(AXE - AMPLITUDE, Y0 + PAS * 1.5)}
    ${troncons}
    ${porte(AXE + AMPLITUDE - 27, Y0 + PAS * 0.56)}
    ${porte(AXE - AMPLITUDE + 12, Y0 + PAS * 1.56)}
    ${texte(AXE + AMPLITUDE - 33, Y0 + PAS * 0.56 + 9, 'porte', { ancre: 'end', graisse: 600, couleur: DOUX })}
    ${texte(316, 42, 'ligne de pente', { ancre: 'end', graisse: 600 })}
    ${trait(`M${n(rx - 5)} ${n(ry + 6)} L${n(rx - 17)} ${n(ry + 21)}`, ENCRE, 2.5, 'marker-end="url(#ill-virage-masse)"')}
    <circle cx="${n(rx)}" cy="${n(ry)}" r="6.5" stroke-width="2.5" style="fill:${SURFACE};stroke:${ENCRE}"/>
    ${texte(160, 80, 'la masse bascule ici,', { ancre: 'end', graisse: 800 })}
    ${texte(160, 96, 'avant la ligne de pente', { ancre: 'end', graisse: 800 })}
    ${etiquettes}`;

  return figure({
    id: 'virage',
    hauteur: 318,
    titre: 'Deux virages enchaînés vus de dessus',
    description: 'Une trace en S descend la pente, découpée en quatre tronçons : transition, entrée, conduite et sortie. '
      + "La ligne de pente est en pointillés, là où les skis pointent vers le bas ; la porte est juste après. "
      + "Un repère sur l'entrée montre où la masse bascule vers l'intérieur : avant la ligne de pente."
      + (active ? ` Le tronçon mis en avant est : ${PHASES.find((p) => p.id === active).nom}.` : ''),
    legende: "Vu de dessus : ta masse bascule vers l'intérieur dès l'entrée, avant la ligne de pente, et tu charges avant la porte.",
    defs: pointe('ill-virage-sens', DOUX, 3) + pointe('ill-virage-pente', ENCRE, 5) + pointe('ill-virage-masse', ENCRE, 4),
    corps,
    attributs: active ? ` data-phase-active="${active}"` : '',
  });
}

/* ---------- 3. Transfert de masse et transfert de charge ---------- */

export function masseEtCharge() {
  // skieur vu de dos, dans un virage à gauche : l'intérieur du virage est à gauche, le pied extérieur à droite
  const NEIGE = 268;
  const membre = (points, epaisseur, couleur, opacite = 1) =>
    `<path d="${chemin(points)}" stroke-width="${epaisseur}" opacity="${opacite}" style="stroke:${couleur}"/>`;
  const ski = (x, y, angle) => `<rect x="-23" y="-3.5" width="46" height="7" rx="2.5" transform="translate(${x} ${y}) rotate(${-angle})" style="fill:${ENCRE}"/>`;

  const corps = `
    ${trait(`M14 ${NEIGE} H306`, BORD, 3)}
    ${trait(`M216 ${NEIGE - 6} V56`, DOUX, 1.6, 'stroke-dasharray="5 5"')}

    ${membre([[133, 182], [121, 222]], 16, DOUX)}
    ${membre([[121, 222], [150, 249]], 14, DOUX)}
    ${membre([[136, 235], [148, 247]], 19, DOUX)}
    ${ski(152, 250.5, 45)}

    ${membre([[160, 174], [186, 216]], 16, ENCRE)}
    ${membre([[186, 216], [216, 250]], 14, ENCRE)}
    ${membre([[202, 234], [214, 248]], 19, ENCRE)}
    ${ski(218, 251.5, 41.5)}

    ${membre([[107, 124], [93, 147], [99, 165]], 11, DOUX)}
    ${membre([[140, 115], [160, 134], [171, 150]], 11, DOUX)}
    ${membre([[143, 168], [126, 122]], 34, DOUX)}
    ${membre([[136, 180], [158, 173]], 26, DOUX)}
    <circle cx="116" cy="92" r="14" style="fill:${DOUX}"/>

    ${trait('M209 56 A214 214 0 0 0 138 70', ACCENT, 3, 'marker-end="url(#ill-masse-masse)"')}
    ${texte(160, 20, 'transfert de masse', { ancre: 'middle', graisse: 800 })}
    ${texte(160, 37, "inclinaison vers l'intérieur", { ancre: 'middle', graisse: 600, couleur: DOUX })}

    ${trait('M186 178 L214 216', AUBE, 7, 'marker-end="url(#ill-masse-charge)"')}
    ${texte(240, 190, 'transfert', { graisse: 800 })}
    ${texte(240, 206, 'de charge', { graisse: 800 })}

    ${trait('M116 262 V246', DOUX, 2, 'marker-end="url(#ill-masse-leger)"')}
    ${texte(190, NEIGE + 20, 'pied intérieur allégé', { ancre: 'end', graisse: 600, couleur: DOUX })}
    ${texte(206, NEIGE + 20, 'pied extérieur', { graisse: 800 })}

    ${trait('M62 190 H22', DOUX, 2, 'marker-end="url(#ill-masse-cote)"')}
    ${texte(10, 208, 'intérieur', { graisse: 600, couleur: DOUX })}
    ${texte(10, 224, 'du virage', { graisse: 600, couleur: DOUX })}
    ${trait('M262 142 H300', DOUX, 2, 'marker-end="url(#ill-masse-cote)"')}
    ${texte(312, 110, 'extérieur', { ancre: 'end', graisse: 600, couleur: DOUX })}
    ${texte(312, 126, 'du virage', { ancre: 'end', graisse: 600, couleur: DOUX })}`;

  return figure({
    id: 'masse',
    hauteur: 298,
    titre: 'Transfert de masse et transfert de charge, skieur vu de dos',
    description: "Un skieur vu de dos, dans un virage, est incliné vers l'intérieur : c'est le transfert de masse, l'inclinaison. "
      + 'Une flèche épaisse descend le long de sa jambe extérieure, longue, fléchie mais porteuse : '
      + "c'est le transfert de charge sur le pied extérieur. Sa jambe intérieure est repliée : pied intérieur allégé.",
    legende: "Le transfert de masse t'incline vers l'intérieur ; le transfert de charge met ton poids sur ton pied extérieur.",
    defs: pointe('ill-masse-masse', ACCENT, 4.5) + pointe('ill-masse-charge', AUBE, 3)
      + pointe('ill-masse-leger', DOUX, 5) + pointe('ill-masse-cote', DOUX, 5),
    corps,
  });
}

/* ---------- 4. Appui languette ---------- */

export function appuiLanguette() {
  // chaussure de profil, pointe du pied à droite ; le tibia est incliné de 20° vers l'avant
  const AX = 126;
  const AY = 192; // articulation de la cheville
  const sin = Math.sin((20 * Math.PI) / 180);
  const cos = Math.cos((20 * Math.PI) / 180);
  // point repéré le long du tibia (h) et vers l'avant (a), à partir de la cheville
  const P = (h, a) => [AX + h * sin + a * cos, AY - h * cos + a * sin];
  const q = (h, a) => P(h, a).map(n).join(' ');

  const corps = `
    <path d="M14 250 H276 Q296 250 310 237" stroke-width="8" style="stroke:${ENCRE}"/>
    <path d="M230 250 H276 Q296 250 310 237" stroke-width="8" style="stroke:${ACCENT}"/>
    ${texte(16, 273, 'ski', { graisse: 600, couleur: DOUX })}

    <path d="M${q(240, -21)} L${q(70, -16)} L${q(70, 10)} L${q(240, 24)} Z" style="fill:${DOUX}" opacity="0.5"/>
    ${texte(P(150, -17)[0] - 9, P(150, -17)[1] + 4, 'tibia', { ancre: 'end', graisse: 600, couleur: DOUX })}

    <path d="M98 196 Q90 216 93 238 H212 Q224 238 222 223 Q219 210 198 206 Q176 202 156 190 Z" stroke-width="2.5" style="fill:${CIEL};stroke:${ENCRE}"/>
    <rect x="87" y="236" width="138" height="10" rx="3.5" style="fill:${ENCRE}"/>
    <path d="M${q(2, 13)} L${q(99, 9)} Q${q(105, 10)} ${q(104, 16)} L${q(99, 25)} L${q(6, 30)} Z" stroke-width="2.5" style="fill:${ACCENT};stroke:${ENCRE}" fill-opacity="0.5"/>
    <path d="M${q(-8, -26)} L${q(84, -23)} Q${q(92, -23)} ${q(92, -15)} L${q(88, 11)} L${q(-2, 14)} Z" stroke-width="2.5" style="fill:${CIEL};stroke:${ENCRE}"/>
    <path d="M${q(30, -4)} L${q(28, 24)} M${q(62, -4)} L${q(60, 22)}" stroke-width="6" style="stroke:${ENCRE}"/>

    ${trait(`M${AX} ${AY - 10} V${AY - 130}`, DOUX, 1.6, 'stroke-dasharray="5 5"')}
    ${trait(`M${q(10, 0)} L${q(130, 0)}`, ENCRE, 1.6, 'stroke-dasharray="5 5"')}
    ${trait(`M${AX + 6} ${AY - 117} A117 117 0 0 1 ${q(117, -6)}`, ACCENT, 2.5, 'marker-end="url(#ill-languette-angle)" marker-start="url(#ill-languette-angle)"')}
    <circle cx="${AX}" cy="${AY}" r="7.5" stroke-width="3" style="fill:${SURFACE};stroke:${ACCENT}"/>
    ${trait(`M${AX - 10} ${AY - 3} L92 181`, DOUX, 1.5)}
    ${texte(88, 172, 'cheville', { ancre: 'end', graisse: 800 })}
    ${texte(88, 188, 'mobile', { ancre: 'end', graisse: 800 })}

    ${trait(`M${q(76, 0)} L${q(71, 34)}`, AUBE, 6, 'marker-end="url(#ill-languette-appui)"')}
    ${texte(208, 128, 'appui languette', { graisse: 800 })}

    ${trait('M230 204 L254 227', AUBE, 6, 'marker-end="url(#ill-languette-pression)"')}
    ${texte(226, 172, 'pression vers', { graisse: 800 })}
    ${texte(226, 188, "l'avant du ski", { graisse: 800 })}`;

  return figure({
    id: 'languette',
    hauteur: 284,
    titre: 'Appui languette : la chaussure de ski vue de profil',
    description: "Une chaussure de ski vue de profil. Le tibia, incliné vers l'avant, presse la languette : c'est l'appui languette. "
      + "La cheville mobile fléchit, et la pression va vers l'avant du ski.",
    legende: "Ton tibia presse la languette, ta cheville reste mobile : la pression va vers l'avant du ski.",
    defs: pointe('ill-languette-angle', ACCENT, 4) + pointe('ill-languette-appui', AUBE, 3) + pointe('ill-languette-pression', AUBE, 3),
    corps,
  });
}

/* ---------- 5. Mouvement vertical ---------- */

export function mouvementVertical() {
  const BANDES = [
    { ...PHASES[0], x0: 10, x1: 84 },
    { ...PHASES[1], x0: 84, x1: 160 },
    { ...PHASES[2], x0: 160, x1: 246 },
    { ...PHASES[3], x0: 246, x1: 310 },
  ];
  const HAUT = 52;
  const BAS = 132;
  const SOL = 160;
  const X_HAUT = 47;
  const X_BAS = 203;
  // hauteur du corps : au plus haut au milieu de la transition, au plus bas au milieu de la conduite
  const hauteur = (x) => {
    const demi = x < X_BAS ? X_BAS - X_HAUT : 347 - X_BAS;
    const k = (1 - Math.cos((Math.PI * (x - (x < X_BAS ? X_HAUT : X_BAS))) / demi)) / 2;
    return x < X_BAS ? HAUT + (BAS - HAUT) * k : BAS - (BAS - HAUT) * k;
  };
  const courbe = [];
  for (let x = 10; x <= 310; x += 4) courbe.push([x, hauteur(x)]);
  // petit repère « corps » : une tige de la neige jusqu'à la courbe, coiffée d'une tête
  const corpsA = (x, opacite) => `<g opacity="${opacite}">${trait(`M${x} ${SOL - 3} V${n(hauteur(x) + 9)}`, ENCRE, 5)}`
    + `<circle cx="${x}" cy="${n(hauteur(x))}" r="7" style="fill:${ENCRE}"/></g>`;

  const bandes = BANDES.map((b) => `
    <rect x="${b.x0 + 1.5}" y="${SOL + 6}" width="${b.x1 - b.x0 - 3}" height="26" rx="6" style="fill:${b.couleur}" fill-opacity="0.22"/>
    ${trait(`M${b.x0 + 6} ${SOL + 32} H${b.x1 - 6}`, b.couleur, 3)}
    ${texte((b.x0 + b.x1) / 2, SOL + 23.5, b.nom, { ancre: 'middle', graisse: 700, halo: false })}`).join('');
  const separations = BANDES.slice(1).map((b) => trait(`M${b.x0} 44 V${SOL + 34}`, BORD, 1.5, 'stroke-dasharray="3 5"')).join('');

  const corps = `
    ${separations}
    ${trait(`M10 ${SOL} H310`, BORD, 3)}
    <path d="${chemin(courbe)} L310 ${SOL} L10 ${SOL} Z" style="fill:${CIEL}" opacity="0.7"/>
    ${corpsA(X_HAUT, 1)}
    ${corpsA(122, 0.4)}
    ${corpsA(X_BAS, 1)}
    ${corpsA(278, 0.4)}
    ${trait(chemin(courbe), ACCENT, 3.5)}
    ${texte(10, 16, 'hauteur du corps', { graisse: 600, couleur: DOUX })}
    ${trait(`M70 ${HAUT + 12} V${HAUT - 4}`, ACCENT, 3, 'marker-end="url(#ill-vertical-haut)"')}
    ${texte(82, HAUT + 2, 'allègement', { graisse: 800 })}
    ${trait(`M${X_BAS} ${BAS - 42} V${BAS - 24}`, AUBE, 6, 'marker-end="url(#ill-vertical-bas)"')}
    ${texte(X_BAS, BAS - 50, 'surpression', { ancre: 'middle', graisse: 800 })}
    ${bandes}`;

  return figure({
    id: 'vertical',
    hauteur: 200,
    titre: "Le mouvement vertical le long d'un virage",
    description: 'Une courbe montre la hauteur du corps le long du virage : au plus haut dans la transition, '
      + "c'est l'allègement ; au plus fléchi dans la conduite, le centre de gravité ramené vers le pied extérieur, c'est la surpression. "
      + 'En dessous, les quatre phases : transition, entrée, conduite, sortie.',
    legende: 'Grand et léger dans la transition, fléchi sur le pied extérieur dans la conduite : la flexion va vers ce pied, pas vers le sol.',
    defs: pointe('ill-vertical-haut', ACCENT, 4) + pointe('ill-vertical-bas', AUBE, 3),
    corps,
  });
}

/* ---------- 6. Le facteur de charge : où va le bassin ? ---------- */

export function facteurDeCharge() {
  // deux panneaux, skieur vu de dos dans un virage à gauche : intérieur à gauche, pied extérieur à droite
  const NEIGE = 214;
  const LARGEUR_PANNEAU = 160;
  const JAMBE = 96; // jambe extérieure tendue, du bassin au pied
  const DIR = [-Math.SQRT1_2, -Math.SQRT1_2]; // du pied vers le bassin, à 45°
  const pied = (ox) => [ox + 128, NEIGE - 8];
  const surLigne = (ox, d) => [pied(ox)[0] + DIR[0] * d, pied(ox)[1] + DIR[1] * d];

  // genou d'une jambe pliée : cuisse et tibia de longueurs fixes, genou du côté de la neige
  const genou = (hanche, cheville, cuisse = 52, tibia = 50) => {
    const dx = cheville[0] - hanche[0];
    const dy = cheville[1] - hanche[1];
    const d = Math.hypot(dx, dy);
    const a = (cuisse * cuisse - tibia * tibia + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, cuisse * cuisse - a * a));
    const mx = hanche[0] + (dx * a) / d;
    const my = hanche[1] + (dy * a) / d;
    return [mx - (dy * h) / d, my + (dx * h) / d];
  };
  const ski = ([x, y]) => `<rect x="-20" y="-3" width="40" height="6" rx="2.5" transform="translate(${n(x)} ${n(y + 5)}) rotate(-38)" style="fill:${ENCRE}"/>`;
  // buste, tête et bras au-dessus du bassin, légèrement penchés vers l'intérieur
  const hautDuCorps = ([x, y], couleur, opacite = 1) => `
    <g opacity="${opacite}">
      ${trait(chemin([[x, y], [x - 8, y - 52]]), couleur, 5)}
      <circle cx="${n(x - 12)}" cy="${n(y - 66)}" r="10" stroke-width="3" style="stroke:${couleur}"/>
      ${trait(chemin([[x - 8, y - 46], [x - 28, y - 22], [x - 32, y - 6]]), couleur, 3)}
      ${trait(chemin([[x - 6, y - 46], [x + 12, y - 24], [x + 18, y - 8]]), couleur, 3)}
    </g>`;
  const bassin = ([x, y], couleur, plein = true) => `<circle cx="${n(x)}" cy="${n(y)}" r="5" stroke-width="2.5" style="stroke:${couleur};fill:${plein ? couleur : SURFACE}"/>`;

  const panneau = (ox, juste) => {
    const p = pied(ox);
    const depart = surLigne(ox, JAMBE);
    const arrivee = juste ? surLigne(ox, 56) : [depart[0] - 30, depart[1] + 36];
    const couleur = juste ? ACCENT : AUBE;
    const jambe = juste
      ? trait(chemin([arrivee, genou(arrivee, p), p]), ENCRE, 6)
      : trait(chemin([arrivee, p]), ENCRE, 6);
    const angle = juste ? '45°' : 'plus couché';
    return `
      ${trait(`M${ox + 8} ${NEIGE} H${ox + LARGEUR_PANNEAU - 8}`, BORD, 3)}
      ${juste
    ? trait(chemin([p, surLigne(ox, JAMBE + 14)]), DOUX, 1.5, 'stroke-dasharray="4 5"')
    : trait(`M${n(depart[0] - 40)} ${n(depart[1])} H${n(depart[0] + 10)}`, DOUX, 1.5, 'stroke-dasharray="4 5"')}
      ${trait(chemin([depart, p]), DOUX, 3, 'stroke-dasharray="2 6" opacity="0.8"')}
      ${bassin(depart, DOUX, false)}
      ${jambe}
      ${ski(p)}
      ${hautDuCorps(arrivee, ENCRE)}
      ${trait(chemin([[depart[0] + (arrivee[0] - depart[0]) * 0.25, depart[1] + (arrivee[1] - depart[1]) * 0.25],
    [depart[0] + (arrivee[0] - depart[0]) * 0.72, depart[1] + (arrivee[1] - depart[1]) * 0.72]]), couleur, 3.5,
    `marker-end="url(#ill-facteur-${juste ? 'juste' : 'faux'})"`)}
      ${bassin(arrivee, couleur)}
      ${texte(ox + LARGEUR_PANNEAU / 2, 22, juste ? 'Juste' : 'Faux', { ancre: 'middle', graisse: 800, taille: 16, couleur })}
      ${texte(p[0] - 6, NEIGE + 20, angle, { ancre: 'end', graisse: 600, couleur: DOUX })}`;
  };

  const corps = `
    ${trait(`M${LARGEUR_PANNEAU} 12 V${NEIGE + 26}`, BORD, 1.5, 'stroke-dasharray="3 5"')}
    ${panneau(0, true)}
    ${panneau(LARGEUR_PANNEAU, false)}`;

  return figure({
    id: 'facteur',
    hauteur: 244,
    titre: 'Le facteur de charge : où va le bassin ?',
    description: "Deux skieurs vus de dos, incliné vers l'intérieur du virage, le point clair marque le bassin de départ. "
      + 'Juste : le bassin glisse vers le pied extérieur, le long de la ligne à 45° qui les relie ; '
      + "la jambe extérieure se plie, l'inclinaison reste la même, et le pied extérieur est chargé. "
      + "Faux : le bassin tombe vers l'intérieur et vers le sol ; la jambe extérieure reste longue et se couche, "
      + "le skieur s'incline davantage mais ne charge pas son pied extérieur.",
    legende: "Charger, c'est plier la jambe extérieure pour amener le bassin vers le pied extérieur. "
      + "Si le bassin tombe vers l'intérieur, tu t'inclines davantage, mais ton pied extérieur n'est pas chargé.",
    defs: pointe('ill-facteur-juste', ACCENT, 4) + pointe('ill-facteur-faux', AUBE, 4),
    corps,
  });
}

/* ---------- Quelle illustration pour quelle fiche ---------- */

const PAR_FICHE = {
  1: skiDeformation,
  2: masseEtCharge,
  3: [facteurDeCharge, masseEtCharge],
  5: masseEtCharge,
  4: appuiLanguette,
  6: [facteurDeCharge, mouvementVertical],
  7: virageVuDeDessus,
  8: virageVuDeDessus,
  11: virageVuDeDessus,
};

/** Illustration de la fiche du cœur demandé ; chaîne vide s'il n'y en a pas. */
export function illustrationDeFiche(coeur) {
  if (typeof coeur !== 'number' || !Object.hasOwn(PAR_FICHE, coeur)) return '';
  return [PAR_FICHE[coeur]].flat().map((dessin) => dessin()).join('');
}
