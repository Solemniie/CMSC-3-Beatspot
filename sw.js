/* ==========================================================================
   sw.js – service worker: makes BeatSpot work offline.
   Tech: Service Worker + Cache API (built into browsers, no framework).

   VERSION LOCK: every deploy has an APP_VERSION (config.js). Each version
   gets its own cache. A new version installs in the background but WAITS;
   the page shows "Update now" and only then switches. So a visitor never
   gets half-old / half-new files, and offline copies stay stable.
   Server requests (chat/board) are never cached: they need the network.
   ========================================================================== */
importScripts('config.js', 'tracks.js');          // gives us APP_VERSION and the song list

const CACHE = 'beatspot-v' + APP_VERSION;
const FONTS = 'beatspot-fonts';
const PRECACHE_MUSIC = true;                      // false = don't save your MP3s for offline (saves space)
const CORE = [
  './', 'index.html', 'style.css', 'config.js', 'tracks.js', 'manifest.webmanifest',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  // every module in js/ must be listed here so the site works offline
  'js/main.js', 'js/router.js', 'js/rerender.js', 'js/actions.js', 'js/utils.js', 'js/store.js',
  'js/data.js', 'js/songs.js', 'js/synth.js', 'js/player.js', 'js/ui.js', 'js/components.js',
  'js/backend.js', 'js/uploads.js', 'js/imports.js', 'js/offline.js', 'js/song-dialogs.js',
  'js/library.js', 'js/views/home.js', 'js/views/discover.js', 'js/views/community.js',
  'js/views/concerts.js', 'js/views/profile.js', 'js/views/player-page.js'
];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));           // fresh copies, bypass HTTP cache
  if (PRECACHE_MUSIC) await Promise.all(TR.flatMap(t => [t.src, t.img]).filter(Boolean).map(u => c.add(u).catch(() => {})));
})()));

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('beatspot-v') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname.endsWith('googleapis.com') || u.hostname.endsWith('gstatic.com')) return e.respondWith(fonts(r));
  if (u.origin !== location.origin) return;       // e.g. the Supabase server: always straight to the network
  e.respondWith(local(r));
});

async function local(r) {
  const c = await caches.open(CACHE);
  let hit = await c.match(r, { ignoreSearch: true });
  if (!hit && r.mode === 'navigate') hit = await c.match('index.html');
  if (hit) return r.headers.has('range') ? ranged(hit, r.headers.get('range')) : hit;
  try {
    const res = await fetch(r);
    if (res.status === 200 && !r.headers.has('range')) c.put(r, res.clone());
    return res;
  } catch (err) { return Response.error(); }
}
// <audio> asks for byte ranges; answer them from the cached full file
async function ranged(res, range) {
  const buf = await res.arrayBuffer(), m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return res;
  const s = +m[1], end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(s, end + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Accept-Ranges': 'bytes',
    'Content-Range': `bytes ${s}-${end}/${buf.byteLength}`, 'Content-Length': end - s + 1 } });
}
// fonts: show the saved copy instantly, refresh it in the background
async function fonts(r) {
  const c = await caches.open(FONTS), hit = await c.match(r);
  const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
