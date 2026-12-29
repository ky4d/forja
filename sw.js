// Service worker de Forja: guarda toda la app en el dispositivo para que funcione
// sin internet (por ejemplo, en un gimnasio sin cobertura).
// La lista y la versión las rellena tools/offline.py; no las edites a mano.
const VERSION = '6881d99290';
const FILES = [
  "./",
  "css/styles.css",
  "fonts/fonts.css",
  "fonts/jakarta-var.woff2",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "index.html",
  "js/anim/motion.js",
  "js/anim/skeleton.js",
  "js/anim/view.js",
  "js/data/catalog.js",
  "js/data/exercises-body.js",
  "js/data/exercises-cardio.js",
  "js/data/exercises-gym.js",
  "js/data/exercises-more.js",
  "js/data/exercises-stretch.js",
  "js/data/exercises.js",
  "js/data/routines.js",
  "js/logic/achievements.js",
  "js/logic/adapt.js",
  "js/logic/backup.js",
  "js/logic/cardio.js",
  "js/logic/compare.js",
  "js/logic/custom.js",
  "js/logic/demo.js",
  "js/logic/favs.js",
  "js/logic/formats.js",
  "js/logic/ghost.js",
  "js/logic/glossary.js",
  "js/logic/gym.js",
  "js/logic/homecards.js",
  "js/logic/intake.js",
  "js/logic/intervals.js",
  "js/logic/moves.js",
  "js/logic/order.js",
  "js/logic/overview.js",
  "js/logic/pain.js",
  "js/logic/pause.js",
  "js/logic/photos.js",
  "js/logic/planner.js",
  "js/logic/plateau.js",
  "js/logic/plates.js",
  "js/logic/profile.js",
  "js/logic/record.js",
  "js/logic/repeat.js",
  "js/logic/rest.js",
  "js/logic/search.js",
  "js/logic/share.js",
  "js/logic/short.js",
  "js/logic/special.js",
  "js/logic/stats.js",
  "js/logic/store.js",
  "js/logic/stretch.js",
  "js/logic/swap.js",
  "js/logic/targets.js",
  "js/logic/tempo.js",
  "js/logic/tests.js",
  "js/logic/voice.js",
  "js/logic/volume.js",
  "js/logic/warmplan.js",
  "js/logic/workout.js",
  "js/logic/year.js",
  "js/main.js",
  "js/nav.js",
  "js/splash.js",
  "js/theme.js",
  "js/util.js",
  "js/vendor/qrcode.js",
  "js/views/achievements.js",
  "js/views/backup.js",
  "js/views/bodymap.js",
  "js/views/builder.js",
  "js/views/card.js",
  "js/views/cardio.js",
  "js/views/charts.js",
  "js/views/compare.js",
  "js/views/diary.js",
  "js/views/exercise.js",
  "js/views/fav.js",
  "js/views/fold.js",
  "js/views/formats.js",
  "js/views/free.js",
  "js/views/gloss.js",
  "js/views/goal.js",
  "js/views/history.js",
  "js/views/home.js",
  "js/views/icons.js",
  "js/views/intake.js",
  "js/views/intervals.js",
  "js/views/library.js",
  "js/views/month.js",
  "js/views/more.js",
  "js/views/note.js",
  "js/views/pain.js",
  "js/views/pause.js",
  "js/views/photos.js",
  "js/views/planlist.js",
  "js/views/plans.js",
  "js/views/plates.js",
  "js/views/player.js",
  "js/views/profile.js",
  "js/views/progress.js",
  "js/views/rest.js",
  "js/views/routines.js",
  "js/views/search.js",
  "js/views/share.js",
  "js/views/stretchcard.js",
  "js/views/targets.js",
  "js/views/tempobar.js",
  "js/views/tests.js",
  "js/views/timepick.js",
  "js/views/ui.js",
  "js/views/volume.js",
  "js/views/warmup.js",
  "js/views/week.js",
  "js/views/year.js",
  "manifest.webmanifest"
];
const CACHE = 'forja-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('forja-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Primero la copia guardada (rápido y sin conexión); si falta, la red.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html').then(r => r || fetch(req));
      return fetch(req);
    })
  );
});
