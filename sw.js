// Service worker de Cap CTT : coquille hors ligne et séances audio préchargées.
const VERSION = 'capctt-v6'; // à incrémenter à chaque déploiement
const AUDIO = 'capctt-audio';
const COQUILLE = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/programme.js', './js/stockage.js', './js/etat.js', './js/lecteur.js', './js/vue.js', './js/installation.js',
  './js/contenu.js', './js/illustrations.js',
  './js/ecrans/lancement.js', './js/ecrans/accueil.js', './js/ecrans/seance.js',
  './js/ecrans/preuves.js', './js/ecrans/reglages.js',
  './js/ecrans/comprendre.js', './js/ecrans/neige.js', './js/ecrans/livret.js',
  './contenu/seances.json', './contenu/coeurs.json',
  './icones/icone-192.png', './icones/icone-512.png',
  './polices/nunito-latin.woff2', './polices/nunito-latin-ext.woff2',
];

// Contenus qui peuvent manquer : mis en cache à part, pour ne pas faire échouer l'installation.
const FACULTATIFS = ['./contenu/fiches.json', './contenu/virage.json'];

const absolue = (chemin) => new URL(chemin, self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const coquille = await caches.open(VERSION);
    await coquille.addAll(COQUILLE);
    for (const fichier of FACULTATIFS) {
      try { await coquille.add(fichier); } catch { /* fichier absent : l'app reste utilisable sans */ }
    }
    const audio = await caches.open(AUDIO);
    const capsule = absolue('audio/capsule.mp3');
    if (!(await audio.match(capsule))) {
      try { await audio.add(capsule); } catch { /* capsule absente : l'app reste utilisable */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const cle of await caches.keys()) if (cle !== VERSION && cle !== AUDIO) await caches.delete(cle);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'precharger') e.waitUntil(precharger(e.data.fichiers ?? []));
});

async function precharger(fichiers) {
  const cache = await caches.open(AUDIO);
  const garder = new Set(['capsule.mp3', ...fichiers].map((f) => absolue(`audio/${f}`)));
  for (const url of garder) {
    if (await cache.match(url)) continue;
    try {
      const r = await fetch(url);
      if (r.ok) await cache.put(url, r);
    } catch { /* hors ligne : on réessaiera au prochain lancement */ }
  }
  for (const requete of await cache.keys()) if (!garder.has(requete.url)) await cache.delete(requete);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/audio/')) e.respondWith(audio(e.request, url));
  else if (url.pathname.includes('/contenu/')) e.respondWith(reseauDabord(e.request));
  else e.respondWith(cacheDabord(e.request));
});

async function cacheDabord(requete) {
  const rep = await caches.match(requete, { ignoreSearch: true });
  if (rep) return rep;
  try {
    return await fetch(requete);
  } catch {
    return (await caches.match(absolue('index.html'))) ?? new Response('Hors ligne', { status: 503 });
  }
}

async function reseauDabord(requete) {
  try {
    const r = await fetch(requete);
    if (r.ok) await (await caches.open(VERSION)).put(requete, r.clone());
    return r;
  } catch {
    return (await caches.match(requete, { ignoreSearch: true }))
      ?? new Response('[]', { headers: { 'Content-Type': 'application/json' } });
  }
}

async function audio(requete, url) {
  const cle = url.origin + url.pathname;
  const cache = await caches.open(AUDIO);
  let rep = await cache.match(cle);
  if (!rep) {
    try {
      rep = await fetch(cle);
    } catch {
      return new Response('', { status: 504 });
    }
    if (!rep.ok) return rep;
    await cache.put(cle, rep.clone());
  }
  const plage = requete.headers.get('range');
  if (!plage) return rep;
  const octets = await rep.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(plage) || [];
  const debut = m[1] ? Number(m[1]) : 0;
  const fin = m[2] ? Math.min(Number(m[2]), octets.byteLength - 1) : octets.byteLength - 1;
  return new Response(octets.slice(debut, fin + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${debut}-${fin}/${octets.byteLength}`,
      'Content-Length': String(fin - debut + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
