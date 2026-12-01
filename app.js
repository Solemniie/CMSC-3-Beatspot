/* ==========================================================================
     We don't rlly have time for a backend, so BeatSpot Guest Demo nalang muna kae ;(
   Everything a visitor does (likes, playlists, chat, posts…) is saved in
   their own browser with localStorage. Songs come from tracks.js.
   ========================================================================== */

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ST = (k, d) => { try { const v = localStorage.getItem('bs_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const SV = (k, v) => { try { localStorage.setItem('bs_' + k, JSON.stringify(v)); } catch (e) { } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { s = Math.max(0, Math.round(s) || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const ago = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
let toastTimer;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('s'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('s'), 2200); };
const T0 = Date.now(), mins = n => T0 - n * 6e4;

/* ---------- data ---------- */
const PAL = ['#22d3ee', '#a855f7', '#f97316', '#ec4899', '#38bdf8', '#22c55e'];
// Artists are built automatically from tracks.js
const ARTISTS = (() => {
  const m = new Map();
  TR.forEach((t, i) => {
    if (!m.has(t.a)) m.set(t.a, { name: t.a, genre: t.genre || 'Lofi', tracks: [], color: PAL[m.size % PAL.length], bio: (typeof BIOS !== 'undefined' && BIOS[t.a]) || 'Lofi artist featured on BeatSpot.' });
    m.get(t.a).tracks.push(i);
  });
  return [...m.values()];
})();
const HUBS = {
  'Midnight Study Club': {
    n: '142K', o: 28,
    m: [['stellarbeat', '“Late Night Notes” is basically the sound of 2 a.m. deadlines, in the best way.', 2], ['beanbagjoe', 'pass ba ang project niyo? hahaha', 5], ['neonpulse', 'The Rhodes chords on this one hit different when you’re cramming.', 8], ['basslinequeen', 'Been using this hub as my study-with-me room since last term. Focus mode unlocked.', 12]],
    b: [['s1', 'BeatSpot Team', 'Welcome to Midnight Study Club', 'Be kind, keep it chill, and share what you’re studying to. Pomodoro sessions every night at 9 PM.', 72, 41], ['s2', 'stellarbeat', 'Exam week playlist swap', 'Drop your favorite focus tracks in the comments and we’ll compile them.', 20, 17]]
  },
  'Rainy Day Radio': {
    n: '89K', o: 17,
    m: [['drizzle_dan', 'Rainy Window on repeat. Typhoon weather, perfect soundtrack.', 3], ['kapeko', 'who else is listening from Davao?', 9]],
    b: [['s3', 'BeatSpot Team', 'Rainy day rules', 'Share your coziest rainy-day tracks. No spoilers for the thunder.', 90, 25]]
  },
  'Coffee Beat Crew': {
    n: '54K', o: 11,
    m: [['latte.lena', 'Coffee Steam + a warm mug = my whole Saturday.', 4]],
    b: [['s4', 'latte.lena', 'Best café study spots in Davao?', 'Looking for quiet places with good wifi and good coffee. Recommendations?', 30, 12]]
  }
};

// Concert: [artist, event name, date, venue, going, interested, genre tag, color, cover track, distance]
const EV = [
  ['Moonlit Keys Live', 'Lofi Night Vol. 3', '2026-12-06', 'SMX Convention Center · Davao City, PH', 312, 847, 'Lofi', '#22d3ee', 0, '10 km'],
  ['Paper Lanterns', 'Rainy Season Sessions', '2026-12-13', 'Cultural Center · Metro Manila, PH', 1284, 3201, 'Chillhop', '#a855f7', 1, '1000 km'],
  ['Tea & Tape', 'Coffee & Beats Fest', '2026-12-20', 'Okada Crystal Pavilion · Parañaque, PH', 984, 1593, 'Jazzhop', '#ec4899', 2, '1000 km'],
  ['Static Bloom', 'Winter Ambient Kick-Off', '2027-01-16', 'Philippine Arena · Bulacan, PH', 156, 423, 'Ambient', '#f97316', 3, '1000 km']
];
const REPLY = ['Same here!', 'Haha true 😄', 'Adding this to my playlist.', 'This track never gets old.', 'Study session starts now 📚', 'Facing finals soon, send help (and more lofi)'];
const BOTS = ['neonpulse', 'kapeko', 'stellarbeat'];
const DEF_ME = { name: 'Guest', bio: 'Music is the answer. Hoping to find new friends who are music fanatics like me. Rock on!', loc: 'Davao City, PH' };
const BANNERS = ['linear-gradient(120deg,#3b0764,#be185d,#f97316)', 'linear-gradient(120deg,#0c4a6e,#0891b2,#22d3ee)', 'linear-gradient(120deg,#14532d,#16a34a,#a3e635)', 'linear-gradient(120deg,#1e1b4b,#7c3aed,#ec4899)'];
const GENRE_COLORS = ['#a855f7', '#22d3ee', '#ec4899', '#f97316', '#22c55e', '#6b6a7e'];
if (!ST('since')) SV('since', new Date().toLocaleString('en', { month: 'long', year: 'numeric' }));

/* ---------- track helpers ---------- */
const key = i => TR[i].src || TR[i].t;                         // stable id even if the list order changes
const idxs = keys => keys.map(k => TR.findIndex(t => (t.src || t.t) == k)).filter(i => i > -1);
const getL = n => ST(n, []);
const has = (n, i) => getL(n).includes(key(i));
const flip = (n, i) => { const l = getL(n), k = key(i); SV(n, l.includes(k) ? l.filter(x => x != k) : [...l, k]); };
const plays = i => ST('plays', {})[key(i)] || 0;
const bg = i => { const t = TR[i % TR.length]; return t.img ? `url(${encodeURI(t.img)}) center/cover` : `linear-gradient(135deg,${t.g[0]},${t.g[1]})`; };
const cov = (i, s) => `<div class="cov" style="width:${s}px;height:${s}px;background:${bg(i)}"></div>`;
const meName = () => ST('me', DEF_ME).name;

/* ==========================================================================
   AUDIO ENGINE
   - Tracks with "src"  -> real MP3/OGG file played through an <audio> element
   - Tracks without it  -> generated lofi (Web Audio)
   Both go through the same volume + equalizer.
   ========================================================================== */
const A = { ctx: null, on: false, i: 0, q: null, step: 0, next: 0, timer: null, sh: false, rp: false, vol: .8, eq: 'Flat', routed: false };
const el = new Audio();
el.preload = 'auto';
const M = { m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], d9: [0, 4, 7, 10, 14] };
const hz = m => 440 * 2 ** ((m - 69) / 12), LEN = 512;
const isFile = () => !!TR[A.i].src;
const q16 = () => 60 / (TR[A.i].bpm || 72) / 4;
const pos = () => isFile() ? el.currentTime || 0 : A.step * q16();
const dur = i => { const t = TR[i == null ? A.i : i]; if (t.src) return (i == null || i == A.i) && isFinite(el.duration) ? el.duration : t.dur || 0; return LEN * 60 / t.bpm / 4; };

function init() {
  if (A.ctx) return;
  const c = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
  const f = (t, fr, g) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = fr; if (g != null) b.gain.value = g; return b; };
  A.bus = c.createGain(); A.lp = f('lowpass', 3800); A.lo = f('lowshelf', 200, 0); A.md = f('peaking', 1500, 0); A.hi = f('highshelf', 4000, 0);
  A.m = c.createGain(); A.m.gain.value = A.vol;
  A.bus.connect(A.lp); A.lp.connect(A.lo); A.lo.connect(A.md); A.md.connect(A.hi); A.hi.connect(A.m); A.m.connect(c.destination);
  // Route MP3 playback through the equalizer. Browsers block this for pages opened
  // straight from disk (file://), so there we fall back to plain volume control.
  if (location.protocol !== 'file:') { try { c.createMediaElementSource(el).connect(A.lo); A.routed = true; } catch (e) { } }
  const b = A.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const n = c.createBufferSource(), h = f('highpass', 3500);
  A.hg = c.createGain(); A.hg.gain.value = isFile() ? 0 : .012;      // vinyl hiss only on generated tracks
  n.buffer = b; n.loop = true; n.connect(h); h.connect(A.hg); A.hg.connect(A.m); n.start();
  el.volume = A.routed ? 1 : A.vol;
}

function tone(t, m, d, v, ty) {
  const c = A.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = ty || 'triangle'; o.frequency.value = hz(m); o.detune.value = (Math.random() - .5) * 14;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(A.bus); o.start(t); o.stop(t + d + .05);
}

function drum(t, k) {
  const c = A.ctx, g = c.createGain(); g.connect(A.bus);
  if (k == 'k') {
    const o = c.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + .15);
    g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); o.start(t); o.stop(t + .35);
  } else {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), sn = k == 's';
    s.buffer = A.nb; f.type = sn ? 'bandpass' : 'highpass'; f.frequency.value = sn ? 1800 : 7000;
    g.gain.setValueAtTime(sn ? .45 : .1, t); g.gain.exponentialRampToValueAtTime(.001, t + (sn ? .18 : .04));
    s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + .2);
  }
}

function sched(s, t) {
  const T = TR[A.i], q = q16(), p = s & 15, [r, ty] = T.p[(s >> 4) % 4], ch = M[ty].map(x => r + x);
  t += s % 2 ? q * .3 : 0;
  if (p == 0) ch.forEach((x, k) => tone(t + k * .012, x, q * 15, .06));
  if (p == 10 && Math.random() < .6) ch.slice(1, 4).forEach(x => tone(t, x, q * 3, .04));
  if (p == 0 || p == 10) tone(t, r - 24, q * 4, .3, 'sine');
  if (p == 0 || p == 10 || (p == 7 && Math.random() < .3)) drum(t, 'k');
  if (p == 4 || p == 12) drum(t, 's');
  if (p % 2 == 0 && Math.random() < .85) drum(t, 'h');
  if ([0, 3, 6, 8, 11, 14].includes(p) && Math.random() < .33)
    tone(t, r + 12 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)] + (Math.random() < .3 ? 12 : 0), q * 3, .05, 'sine');
}

function tick() {
  if (!A.on || isFile()) return;
  const c = A.ctx;
  while (A.next < c.currentTime + .2) {
    sched(A.step, A.next); A.next += q16(); A.step++;
    if (A.step >= LEN) { skip(1, true); return; }
  }
}

function load(i) {
  A.i = (i + TR.length) % TR.length; A.step = 0;
  const p = ST('plays', {}), k = key(A.i);
  p[k] = (p[k] || 0) + 1; SV('plays', p);
  SV('history', [k, ...getL('history').filter(x => x != k)].slice(0, 30));
  if (isFile()) { el.src = TR[A.i].src; } else { el.pause(); if (A.ctx) A.next = A.ctx.currentTime + .05; }
  if (A.hg) A.hg.gain.value = isFile() ? 0 : .012;
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: TR[A.i].t, artist: TR[A.i].a });
  mini();
}

function play() {
  init(); A.ctx.resume();
  if (isFile()) { el.play().catch(() => toast('Can’t load that file – check the path in tracks.js')); }
  else { A.next = A.ctx.currentTime + .05; if (!A.timer) A.timer = setInterval(tick, 40); }
  A.on = true; ui();
}

function pause() { if (isFile()) el.pause(); else if (A.ctx) A.ctx.suspend(); A.on = false; ui(); }
const toggle = () => A.on ? pause() : play();
function skip(d, auto) {
  let n;
  if (auto && A.rp) n = A.i;
  else if (A.sh) n = A.q ? A.q[Math.floor(Math.random() * A.q.length)] : Math.floor(Math.random() * TR.length);
  else if (A.q && A.q.includes(A.i)) n = A.q[(A.q.indexOf(A.i) + d + A.q.length) % A.q.length];
  else n = A.i + d;
  load(n); play();
  if (location.hash == '#/player') render();
}

/** Play track i. "list" makes next/prev stay inside that list (playlist, artist…). */
function playIdx(i, list, force) {
  if (list) A.q = list; else if (!A.q || !A.q.includes(i)) A.q = null;
  if (!force && i === A.i && pos() > 0) { toggle(); return; }
  load(i); play();
}

function seek(f) {
  if (isFile()) { if (isFinite(el.duration)) el.currentTime = f * el.duration; }
  else { A.step = Math.floor(f * LEN); if (A.ctx) A.next = A.ctx.currentTime + .05; }
}

function setVol(v) { A.vol = v; if (A.m) A.m.gain.value = v; if (!A.routed) el.volume = v; }
const EQ = { Flat: [0, 0, 0], 'Bass Boost': [9, 0, 0], Vocal: [-2, 6, 0], Treble: [0, 0, 8], Custom: [4, -2, 5] };
function setEQ(n) { A.eq = n; init();[A.lo.gain.value, A.md.gain.value, A.hi.gain.value] = EQ[n]; }
el.onended = () => skip(1, true);
el.onerror = () => { if (A.on && isFile()) toast('Can’t load “' + TR[A.i].t + '” – check the path in tracks.js'); };
el.onloadedmetadata = () => prog();
// Find out how long each local file is (for the lists)
TR.forEach((t, i) => { if (t.src) { const a = new Audio(); a.preload = 'metadata'; a.src = t.src; a.onloadedmetadata = () => { t.dur = a.duration; $$(`[data-dur="${i}"]`).forEach(e => e.textContent = fmt(a.duration)); }; } });
// Lock-screen / headset buttons
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', play); ms.setActionHandler('pause', pause);
  ms.setActionHandler('nexttrack', () => skip(1)); ms.setActionHandler('previoustrack', () => skip(-1));
}

/* ==========================================================================
   UI HELPERS
   ========================================================================== */
function prog() {
  const p = pos(), d = dur(), f = d ? p / d * 100 : 0;
  $$('.pgv').forEach(e => { e.style.setProperty('--p', f + '%'); if (document.activeElement !== e) e.value = f * 10; });
  $$('.tcur').forEach(e => e.textContent = fmt(p));
  $$('.trem').forEach(e => e.textContent = '-' + fmt(d - p));
}

function ui() {
  $$('[data-pp]').forEach(e => { e.textContent = A.on ? '❚❚' : '▶'; e.setAttribute('aria-label', A.on ? 'Pause' : 'Play'); });
  document.body.classList.toggle('on-air', A.on);
  $$('.tr[data-i]').forEach(e => e.classList.toggle('cur', +e.dataset.i == A.i && (A.on || pos() > 0)));
  $$('.sh').forEach(e => e.classList.toggle('on', A.sh));
  $$('.rp').forEach(e => e.classList.toggle('on', A.rp));
  $$('.hrt').forEach(e => { const i = e.dataset.i != null ? +e.dataset.i : A.i; e.textContent = has('liked', i) ? '♥' : '♡'; });
  prog();
}

function mini() {
  const T = TR[A.i];
  $('#mini').innerHTML = `<div class="t" data-go="player" role="link" tabindex="0" aria-label="Open player">${cov(A.i, 40)}<div><b>${esc(T.t)}</b><span class="mu">${esc(T.a)}</span></div></div><input class="pgv pg" type="range" min="0" max="1000" data-seek aria-label="Seek"><div class="c"><button class="sh" data-a="sh" aria-label="Shuffle">⇄</button><button data-a="prev" aria-label="Previous">⏮</button><button class="pp" data-pp data-a="tog" aria-label="Play">▶</button><button data-a="next" aria-label="Next">⏭</button><button class="rp" data-a="rp" aria-label="Repeat">↻</button></div><div class="k">${T.src ? 'LOCAL FILE' : 'LOSSLESS · 1411 KBPS'}</div>`;
  ui();
}

const dlg = $('#dlg');
/** Form dialog. cb receives the FormData when "Save" is pressed. cb=null -> info only. */
function modal(title, html, cb) {
  dlg.innerHTML = `<form method="dialog"><h2>${title}</h2>${html}<div class="dact">${cb ? '<button value="x" formnovalidate class="sm">Cancel</button>' : ''}<button value="ok" class="big" style="--c:var(--ac)">${cb ? 'Save' : 'Close'}</button></div></form>`;
  dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  dlg.onclose = () => { if (cb && dlg.returnValue == 'ok') cb(new FormData(dlg.querySelector('form'))); dlg.returnValue = ''; };
  dlg.showModal();
}

/** Simple action menu. items = [[label, function], ...] */
function sheet(title, items) {
  dlg.innerHTML = `<div class="sheet"><h2>${esc(title)}</h2>${items.map((x, k) => `<button class="opt" data-k="${k}">${x[0]}</button>`).join('')}<button class="opt" data-k="x">Close</button></div>`;
  dlg.onclose = null;
  dlg.onclick = e => { const b = e.target.closest('button'); if (e.target === dlg || (b && b.dataset.k == 'x')) return dlg.close(); if (b) { dlg.close(); items[b.dataset.k][1](); } };
  dlg.showModal();
}

const inLibrary = () => location.hash.startsWith('#/library') || location.hash.startsWith('#/playlist');
function trackMenu(i) {
  sheet(TR[i].t, [
    [has('liked', i) ? '♥ Remove from Liked Songs' : '♡ Add to Liked Songs', () => { flip('liked', i); ui(); if (inLibrary()) render(); }],
    ['＋ Add to playlist', () => pickPlaylist(i)],
    ['⬇ Download', () => download(i)]
  ]);
}

function pickPlaylist(i) {
  const pls = ST('pls', []);
  sheet('Add to playlist', [...pls.map(p => [esc(p.name), () => { if (!p.keys.includes(key(i))) p.keys.push(key(i)); SV('pls', pls); toast('Added to “' + p.name + '”'); }]), ['＋ New playlist', () => newPlaylist(i)]]);
}

function newPlaylist(i) {
  modal('New playlist', '<input name="n" required maxlength="30" placeholder="Playlist name" autofocus>', f => {
    const pls = ST('pls', []); pls.push({ id: 'p' + Date.now(), name: f.get('n').trim(), keys: i != null ? [key(i)] : [] });
    SV('pls', pls); toast('Playlist created'); if (inLibrary()) render();
  });
}

function download(i) {
  const t = TR[i];
  if (!t.src) return toast('Generated demo tracks have no file. Add MP3s in tracks.js to enable downloads.');
  const a = document.createElement('a'); a.href = t.src; a.download = t.t + '.mp3'; a.click();
  if (!has('dl', i)) flip('dl', i);
  toast('Downloading “' + t.t + '”');
}

/* ==========================================================================
   VIEWS
   ========================================================================== */
const NAV = [['home', 'Home', '⌂'], ['community', 'Community', '◎'], ['concerts', 'Concerts', '◈'], ['profile', 'Profile', '◉'], ['library', 'Library', '▤']];
const LIB = [['liked', 'Liked Songs'], ['playlists', 'My Playlists'], ['downloaded', 'Downloaded'], ['history', 'History']];
const sec = (t, l) => `<div class="sec"><h2>${t}</h2>${l || ''}</div>`;
const link = (to, txt) => `<a role="link" tabindex="0" data-go="${to}">${txt}</a>`;

function shell(a, body) {
  return `<div class="app"><aside aria-label="Sidebar"><div class="logo"><i>♫</i><span>Beat<b>Spot</b></span></div><nav aria-label="Main">${NAV.slice(0, 4).map(n => `<a class="nv${a == n[0] ? ' on' : ''}" href="#/${n[0]}"><span>${n[2]}</span>${n[1]}</a>`).join('')}</nav><div class="lib">LIBRARY</div>${LIB.map(l => `<a class="ll${a == 'lib-' + l[0] ? ' on' : ''}" href="#/library/${l[0]}">${l[1]}</a>`).join('')}</aside><main id="main">${body}<footer class="foot mu">BeatSpot demo · <a href="#" data-a="credits">Music credits</a></footer></main></div>`;
}

const trRow = (i, n, hot) => {
  const t = TR[i];
  return `<div class="tr" data-i="${i}" data-a="row" role="button" tabindex="0">${cov(i, 40)}<span class="n">${n}</span><div class="m"><b>${esc(t.t)}${hot ? '<span class="hot">HOT</span>' : ''}</b><small>${esc(t.a)}</small></div><div class="r"><span data-dur="${i}">${fmt(dur(i))}</span><br>${plays(i)} plays</div><button class="ib hrt" data-a="like" data-i="${i}" aria-label="Like"></button><button class="ib" data-a="menu" data-i="${i}" aria-label="More options">⋯</button></div>`;
};

const listCard = (list, empty) => list.length ? `<div class="card">${list.map((i, k) => trRow(i, k + 1)).join('')}</div>` : `<div class="card"><p class="mu" style="padding:18px">${empty}</p></div>`;
const playAll = list => list.length ? `<button class="chip on" data-a="playall" data-l="${list}">▶ Play all</button>` : '';
const artHTML = (a, n) => `<div class="art" role="link" tabindex="0" data-go="artist/${n}"><div class="ring" style="--c:${a.color}"><div style="background:${bg(a.tracks[0])}"></div></div>${esc(a.name)}<small>${esc(a.genre)}</small></div>`;
const fdate = d => new Date(d + 'T00:00').toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });

function evCard(e) {
  const k = EV.indexOf(e), on = getL('going').includes(k), n = e[4] + (on ? 1 : 0);
  return `<div class="card ev"><div class="im" style="background:${bg(e[8])}"><span class="chip" style="position:absolute;left:12px;top:12px;background:#000a">📍 ${e[9]}</span><span class="chip" style="position:absolute;right:12px;top:12px;color:${e[7]}">${e[6]}</span></div><div class="bd"><h2>${esc(e[0])}</h2><div style="color:${e[7]};font-size:12px;margin:2px 0">${esc(e[1])}</div><div>${fdate(e[2])}</div><div class="mu">${esc(e[3])}</div><div class="mu" style="margin-top:6px"><span style="color:var(--cy)">✓</span> ${n} going &nbsp; ${e[5]} interested</div><div class="acts"><button class="big${on ? ' on' : ''}" style="--c:${e[7]}" data-a="going" data-k="${k}">${on ? 'You’re going ✓' : 'I’m Going'}</button><button class="sm" data-a="meetup" data-k="${k}">Meetup</button></div></div></div>`;
}

const cal = ym => {
  const [y, mo] = ym.split('-').map(Number), m = mo - 1, off = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  let h = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<b>${d}</b>`).join('') + '<i></i>'.repeat(off);
  for (let d = 1; d <= days; d++) {
    const e = EV.find(e => e[2] == `${ym}-${String(d).padStart(2, '0')}`);
    h += `<div class="cd${e ? ' has' : ''}"${e ? ` style="--c:${e[7]}"` : ''}>${d}${e ? `<span>${esc(e[0])}</span>` : ''}</div>`;
  }
  return `<div class="cal" role="img" aria-label="Calendar">${h}</div>`;
};

const V = {
  home() {
    const h = new Date().getHours(), g = h < 12 ? 'Good morning,' : h < 18 ? 'Good afternoon,' : 'Good evening,', me = meName();
    const up = EV[0], hotAt = i => TR[i].hot;
    return shell('home', `<div class="hd"><div><small>${g}</small><h1>${esc(me)}</h1></div><div class="av" data-go="profile" role="link" tabindex="0" aria-label="Profile">${esc(me[0].toUpperCase())}</div></div>
<div class="hero"><span class="tag">● LIVE HUB</span><h2>Midnight Study Club is buzzing right now</h2><button class="btn" data-a="joinhero">Join →</button></div>
${sec('Featured Artists', link('artists', 'See all'))}
<div class="row">${ARTISTS.slice(0, 4).map(artHTML).join('')}</div>
${sec('Trending Now', link('chart', 'View chart'))}
<div class="card">${TR.slice(0, 5).map((_, i) => trRow(i, i + 1, hotAt(i))).join('')}</div>
${sec('Community Picks', link('community', 'Explore'))}
<div class="row">${[['Study Session Essentials', 'Rj Poiroux', 74, [0, 1, 2, 3]], ['Where Is My Mind', 'Fretto', 39, [3, 4, 0, 2]], ['Winter 2026', 'Shylo Popkin', 166, [4, 4, 1, 1]]].map(p => `<div class="pk" data-a="row" data-i="${p[3][0] % TR.length}" role="button" tabindex="0"><div class="g">${p[3].map(i => `<div style="background:${bg(i)}"></div>`).join('')}</div><b>${p[0]}</b><span class="mu">by ${p[1]} · ${p[2]} tracks</span></div>`).join('')}</div>
<div class="card up" data-go="concerts" role="link" tabindex="0">${cov(up[8], 48)}<div style="flex:1"><small>UPCOMING NEAR YOU</small><div class="sf" style="font-size:15px">${esc(up[0])}</div><span class="mu">${fdate(up[2])} · ${esc(up[3])}</span></div><span style="color:var(--ac)">→</span></div>`);
  },
  chart() {
    const order = TR.map((_, i) => i).sort((a, b) => plays(b) - plays(a) || a - b);
    return shell('home', `<div class="hd"><div><small><a href="#/home">‹ Home</a></small><h1>Trending Chart</h1></div>${playAll(order)}</div><div class="card">${order.map((i, k) => trRow(i, k + 1, TR[i].hot)).join('')}</div>`);
  },
  artists() { return shell('home', `<div class="hd"><div><small><a href="#/home">‹ Home</a></small><h1>Artists</h1></div></div><div class="row" style="flex-wrap:wrap;gap:22px">${ARTISTS.map(artHTML).join('')}</div>`); },
  artist(n) {
    const a = ARTISTS[+n]; if (!a) return V.artists();
    const fol = getL('fol').includes(a.name), evs = EV.filter(e => e[0].toLowerCase().startsWith(a.name.toLowerCase()));
    return shell('home', `<div class="ban" style="background:${bg(a.tracks[0])}"></div><div class="pro"><div class="av" style="width:76px;height:76px;border-radius:20px;font-size:28px">${esc(a.name[0])}</div><div style="flex:1;padding-bottom:6px"><h1 style="font-size:22px">${esc(a.name)}</h1><span class="mu">${esc(a.genre)} · ${a.tracks.length} tracks</span></div><button class="chip${fol ? ' on' : ''}" data-a="follow" data-n="${esc(a.name)}">${fol ? 'Following ✓' : 'Follow'}</button></div>
<p style="margin:12px 0">${esc(a.bio)}</p>${playAll(a.tracks)}${sec('Tracks')}<div class="card">${a.tracks.map((i, k) => trRow(i, k + 1)).join('')}</div>${evs.length ? sec('Upcoming shows') + evs.map(evCard).join('') : ''}`);
  },
  community() {
    const names = Object.keys(HUBS), cur = ST('hub', names[0]), H = HUBS[cur] || HUBS[names[0]], joined = ST('joined', [names[0]]), on = joined.includes(cur), tab = ST('htab', 'chat');
    const msgs = [...H.m.map(m => ({ u: m[0], t: m[1], ts: mins(m[2]) })), ...(ST('chat', {})[cur] || [])];
    const mine = (ST('board', {})[cur] || []).slice().reverse(), voted = ST('voted', []);
    const post = (p, pin) => `<div class="card post"><button class="vote${voted.includes(p.id) ? ' on' : ''}" data-a="vote" data-id="${p.id}" aria-label="Upvote">▲<b>${p.v + (voted.includes(p.id) ? 1 : 0)}</b></button><div style="flex:1;min-width:0"><b>${pin ? '📌 ' : ''}${esc(p.title)}</b><p>${esc(p.t)}</p><span class="mu">${esc(p.u)} · ${ago(p.ts)}</span></div>${p.mine ? `<button class="ib" data-a="delpost" data-id="${p.id}" aria-label="Delete post">✕</button>` : ''}</div>`;
    const board = `<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0"><span class="mu">${H.b.length + mine.length} posts</span><button class="chip on" data-a="newpost"${on ? '' : ' disabled'}>＋ New post</button></div>${mine.map(p => post(p)).join('')}${H.b.map(b => post({ id: b[0], u: b[1], title: b[2], t: b[3], ts: mins(b[4] * 60), v: b[5] }, 1)).join('')}`;
    const chat = `<div class="chat"><div class="msgs" id="msgs" role="log" aria-live="polite">${msgs.map(msgHTML).join('')}</div><div class="inp"><input id="ci" aria-label="Message" ${on ? '' : 'disabled'} placeholder="${on ? 'Message ' + esc(cur) + '…' : 'Join this hub to chat'}" maxlength="300"><button data-a="note" title="Share now playing" aria-label="Share now playing">♫</button><button class="go" data-a="send" aria-label="Send">➜</button></div></div>`;
    return shell('community', `<div class="hd"><h1>Community Hubs</h1></div><div class="chips">${names.map(n => `<button class="chip${n == cur ? ' on' : ''}" data-a="hub" data-n="${esc(n)}">${esc(n)}${joined.includes(n) ? ' ★' : ''}</button>`).join('')}</div>
<div class="hubh"><div class="av" style="width:46px;height:46px;background:linear-gradient(135deg,var(--ac),var(--pk))">${esc(cur[0])}</div><div style="flex:1"><b>${esc(cur)}</b><div class="mu">${H.n} members · <span style="color:var(--cy)">● ${H.o} online</span></div></div><button class="chip${on ? ' on' : ''}" data-a="join">${on ? 'Joined ✓' : 'Join'}</button></div>
<div class="tabs"><button class="tab${tab == 'chat' ? ' on' : ''}" data-a="htab" data-t="chat"># Live Chat</button><button class="tab${tab == 'board' ? ' on' : ''}" data-a="htab" data-t="board">📌 Bulletin Board</button></div>${tab == 'chat' ? chat : board}`);
  },
  concerts() {
    const yms = [...new Set(EV.map(e => e[2].slice(0, 7)))], mo = ST('mo', 'All'), view = ST('cv', 'list');
    const lab = ym => new Date(ym + '-01T00:00').toLocaleString('en', { month: 'short', year: 'numeric' });
    const ym = mo != 'All' ? mo : yms[0], L = EV.filter(e => mo == 'All' || e[2].startsWith(mo));
    return shell('concerts', `<div class="hd"><h1>Concerts &amp; Events</h1><div class="seg" style="margin:0;width:170px"><button class="${view == 'list' ? 'on' : ''}" data-a="cv" data-v="list">List</button><button class="${view == 'cal' ? 'on' : ''}" data-a="cv" data-v="cal">Calendar</button></div></div>
<div class="chips">${['All', ...yms].map(m => `<button class="chip${m == mo ? ' on' : ''}" data-a="mo" data-m="${m}">${m == 'All' ? 'All dates' : lab(m)}</button>`).join('')}</div><div class="mu" style="margin-bottom:14px">● Davao City, PH · within 1000 km</div>
${view == 'cal' ? cal(ym) : ''}${L.map(evCard).join('') || '<p class="mu">No events this month.</p>'}`);
  },
  profile() {
    const me = ST('me', DEF_ME), tab = ST('ptab', 'stats'), ac = ST('ac', '#a855f7'), P = ST('plays', {}), pls = ST('pls', []);
    const total = Object.values(P).reduce((a, b) => a + b, 0), top = TR.map((_, i) => i).filter(i => plays(i)).sort((a, b) => plays(b) - plays(a)).slice(0, 5);
    const gen = {}; TR.forEach((t, i) => { gen[t.genre || 'Other'] = (gen[t.genre || 'Other'] || 0) + plays(i); });
    const G = Object.entries(gen).sort((a, b) => b[1] - a[1]);
    const body = tab == 'stats' ? `<h2 style="font-size:18px;margin:6px 0 10px">Genre Breakdown</h2><div class="card" style="padding:14px 18px">${total ? G.map((g, k) => `<div class="bar"><span>${esc(g[0])}</span><i><u style="width:${Math.round(g[1] / total * 100)}%;background:${GENRE_COLORS[k % 6]}"></u></i><span>${Math.round(g[1] / total * 100)}%</span></div>`).join('') : '<p class="mu">Play some tracks and your genre breakdown will show up here.</p>'}</div><h2 style="font-size:18px;margin:24px 0 10px">Most Played</h2>${listCard(top, 'Nothing played yet.')}`
      : tab == 'lists' ? `<h2 style="font-size:18px;margin:6px 0 10px">Playlists</h2>${plCards(pls)}`
        : `<h2 style="font-size:18px;margin:6px 0 10px">Accent color</h2><div class="chips">${['#a855f7', '#22d3ee', '#ec4899', '#f97316'].map(c => `<button class="chip" data-a="ac" data-c="${c}" aria-label="Accent ${c}" style="${c == ac ? 'border-color:' + c : ''}"><i style="width:14px;height:14px;border-radius:50%;background:${c}"></i>${c == ac ? 'Selected' : ''}</button>`).join('')}</div><h2 style="font-size:18px;margin:20px 0 10px">Banner</h2><div class="chips">${BANNERS.map((b, k) => `<button class="chip" data-a="bn" data-k="${k}" aria-label="Banner ${k + 1}" style="${k == ST('bn', 0) ? 'border-color:var(--ac)' : ''}"><i style="width:44px;height:14px;border-radius:6px;background:${b}"></i></button>`).join('')}</div><h2 style="font-size:18px;margin:20px 0 10px">Data</h2><button class="chip" data-a="reset">Reset all my BeatSpot data</button>`;
    return shell('profile', `<div class="ban" style="background:${BANNERS[ST('bn', 0)]}"></div><div class="pro"><div class="av" style="width:76px;height:76px;border-radius:20px;font-size:28px;border:3px solid var(--ac)">${esc(me.name[0].toUpperCase())}</div><div style="flex:1;padding-bottom:6px"><h1 style="font-size:22px">${esc(me.name)}</h1><span class="mu">@${esc(me.name.toLowerCase().replace(/\W/g, '')) || 'guest'} · ${esc(me.loc)}</span></div><button class="chip on" data-a="editme">Edit Profile</button></div>
<p style="margin:12px 0 4px">${esc(me.bio)}</p><span class="mu">Joined ${esc(ST('since', ''))}</span>
<div class="st">${[[getL('fol').length, 'Following'], [pls.length, 'Playlists'], [total, 'Plays'], [getL('going').length, 'Concerts']].map(s => `<div class="card"><b>${s[0]}</b><small>${s[1]}</small></div>`).join('')}</div>
<div class="tabs">${[['stats', 'Listening Stats'], ['lists', 'Playlists'], ['cust', 'Customize']].map(t => `<button class="tab${t[0] == tab ? ' on' : ''}" data-a="ptab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>${body}`);
  },
  library(tab) {
    tab = LIB.some(l => l[0] == tab) ? tab : 'liked';
    const L = { liked: idxs(getL('liked')), downloaded: idxs(getL('dl')), history: idxs(getL('history')) };
    const body = tab == 'playlists' ? `<div style="margin-bottom:14px"><button class="chip on" data-a="newpl">＋ New playlist</button></div>${plCards(ST('pls', []))}`
      : `<div style="margin-bottom:14px;display:flex;gap:8px">${playAll(L[tab])}${tab == 'history' && L.history.length ? '<button class="chip" data-a="clearhist">Clear history</button>' : ''}</div>${listCard(L[tab], { liked: 'Tap ♡ on any track to save it here.', downloaded: 'Tracks you download show up here. (Needs local MP3s – see tracks.js.)', history: 'Songs you play will appear here.' }[tab])}`;
    return shell('lib-' + tab, `<div class="hd"><h1>${LIB.find(l => l[0] == tab)[1]}</h1></div><div class="chips">${LIB.map(l => `<a class="chip${l[0] == tab ? ' on' : ''}" href="#/library/${l[0]}">${l[1]}</a>`).join('')}</div>${body}`);
  },
  playlist(id) {
    const p = ST('pls', []).find(x => x.id == id); if (!p) return V.library('playlists');
    const L = idxs(p.keys);
    return shell('lib-playlists', `<div class="hd"><div><small><a href="#/library/playlists">‹ My Playlists</a></small><h1>${esc(p.name)}</h1></div><div style="display:flex;gap:8px">${playAll(L)}<button class="chip" data-a="delpl" data-id="${p.id}">Delete</button></div></div>${listCard(L, 'Empty playlist. Use ⋯ on any track → Add to playlist.')}`);
  },
  player() {
    const T = TR[A.i], tab = ST('pt', 'Player'), noEQ = isFile() && location.protocol == 'file:';
    return shell('player', `<div class="hd"><a class="mu" href="#/home">‹ Home</a><span class="lb">${T.src ? 'LOCAL FILE' : 'LOSSLESS · 1411 KBPS'}</span><button class="ib" data-a="menu" aria-label="More options">⋯</button></div>
<div class="pl"><div class="disc" style="background:${T.img ? bg(A.i) : `radial-gradient(circle at 35% 30%,${T.g[0]},${T.g[1]} 70%)`}"></div></div>
<div style="display:flex;justify-content:space-between;align-items:center"><div><h1 style="font-size:26px">${esc(T.t)}</h1><span class="mu">${esc(T.a)}</span></div><button class="hrt" data-a="like" aria-label="Like" style="font-size:24px"></button></div>
<div class="seg">${['Player', 'Lyrics', 'Queue'].map(t => `<button class="${t == tab ? 'on' : ''}" data-a="pt" data-t="${t}">${t}</button>`).join('')}</div>
${tab == 'Player' ? `<input class="pgv" type="range" min="0" max="1000" data-seek aria-label="Seek"><div style="display:flex;justify-content:space-between" class="mu"><span class="tcur"></span><span class="trem"></span></div>
<div class="ctl"><button class="sh" data-a="sh" aria-label="Shuffle">⇄</button><button data-a="prev" aria-label="Previous">⏮</button><button class="pp" data-pp data-a="tog" aria-label="Play">▶</button><button data-a="next" aria-label="Next">⏭</button><button class="rp" data-a="rp" aria-label="Repeat">↻</button></div>
<div style="display:flex;gap:10px;align-items:center" class="mu">🔈<input type="range" min="0" max="100" value="${A.vol * 100}" style="--p:${A.vol * 100}%" data-vol aria-label="Volume">🔊</div>
<div class="chips" style="margin-top:14px">${Object.keys(EQ).map(n => `<button class="chip${n == A.eq ? ' on' : ''}" data-a="eq" data-n="${n}">${n}</button>`).join('')}</div>${noEQ ? '<p class="mu">The equalizer needs the site to run on a web server (Live Server or hosting) for MP3 tracks.</p>' : ''}`
        : tab == 'Lyrics' ? `<div class="card" style="padding:28px;text-align:center">${T.lyrics ? `<p style="white-space:pre-line">${esc(T.lyrics)}</p>` : `<p class="sf" style="font-size:20px">♪ Instrumental ♪</p><p class="mu" style="margin-top:8px">No lyrics for this track.</p>`}</div>`
          : `<div class="card">${(A.q || TR.map((_, i) => i)).map((i, k) => trRow(i, k + 1)).join('')}</div>`}`);
  }
};

function plCards(pls) {
  return pls.length ? `<div class="chips" style="gap:12px">${pls.map(p => `<a class="card plc" href="#/playlist/${p.id}"><b>${esc(p.name)}</b><span class="mu">${p.keys.length} tracks</span></a>`).join('')}</div>` : '<div class="card"><p class="mu" style="padding:18px">No playlists yet. Create one, then use ⋯ on any track → Add to playlist.</p></div>';
}

function msgHTML(m) {
  return `<div class="msg"><div class="av" style="background:linear-gradient(135deg,var(--ac),var(--cy))">${esc(m.u[0].toUpperCase())}</div><div><b>${esc(m.u)}</b><time>${ago(m.ts)}</time><div>${esc(m.t)}</div></div></div>`;
}

/* ==========================================================================
   ROUTER  (#/home, #/artist/2, #/library/liked …)
   ========================================================================== */
function render() {
  const [r, arg] = location.hash.replace('#/', '').split('/'), name = V[r] ? r : 'home';
  $('#v').innerHTML = V[name](arg);
  $('#bn').innerHTML = NAV.map(n => `<a class="${name == n[0] || (n[0] == 'library' && (name == 'playlist')) ? 'on' : ''}" href="#/${n[0]}${n[0] == 'library' ? '/liked' : ''}"><span>${n[2]}</span>${n[1]}</a>`).join('');
  document.documentElement.style.setProperty('--ac', ST('ac', '#a855f7'));
  const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight;
  scrollTo(0, 0); ui();
}

addEventListener('hashchange', render);

/* ==========================================================================
   EVENTS (one listener for the whole app)
   ========================================================================== */
const track = d => d.i != null ? +d.i : A.i;
const ACT = {
  row(d) { playIdx(+d.i); },
  playall(d) { const l = d.l.split(',').map(Number); playIdx(l[0], l, true); },
  tog: toggle, prev: () => skip(-1), next: () => skip(1),
  sh() { A.sh = !A.sh; ui(); }, rp() { A.rp = !A.rp; ui(); },
  like(d) { flip('liked', track(d)); ui(); if (inLibrary()) render(); },
  menu(d) { trackMenu(track(d)); },
  eq(d) { setEQ(d.n); render(); },
  pt(d) { SV('pt', d.t); render(); },
  credits() { modal('Music credits', `<div style="max-height:50vh;overflow:auto">${TR.filter(t => t.src && t.credit).map(t => `<p style="margin:8px 0">${esc(t.credit)}</p>`).join('') || '<p class="mu">Demo beats are generated by BeatSpot (original, royalty-free). </p>'}</div>`); },
  /* community */
  hub(d) { SV('hub', d.n); render(); },
  join() { const h = ST('hub', Object.keys(HUBS)[0]), j = ST('joined', [Object.keys(HUBS)[0]]); SV('joined', j.includes(h) ? j.filter(x => x != h) : [...j, h]); render(); },
  joinhero() { const h = Object.keys(HUBS)[0], j = ST('joined', [h]); if (!j.includes(h)) SV('joined', [...j, h]); SV('hub', h); SV('htab', 'chat'); location.hash = '#/community'; },
  htab(d) { SV('htab', d.t); render(); },
  send: chat,
  note() { const i = $('#ci'); if (i && !i.disabled) { i.value = '🎧 Now playing: ' + TR[A.i].t + ' by ' + TR[A.i].a; chat(); } },
  newpost() { modal('New post', '<input name="t" required maxlength="60" placeholder="Title" autofocus><textarea name="b" required maxlength="400" rows="4" placeholder="What’s on your mind?"></textarea>', f => addPost(f.get('t').trim(), f.get('b').trim())); },
  vote(d) { const v = ST('voted', []); SV('voted', v.includes(d.id) ? v.filter(x => x != d.id) : [...v, d.id]); render(); },
  delpost(d) { const b = ST('board', {}), h = ST('hub', Object.keys(HUBS)[0]); b[h] = (b[h] || []).filter(p => p.id != d.id); SV('board', b); render(); },
  /* concerts */
  mo(d) { SV('mo', d.m); render(); }, cv(d) { SV('cv', d.v); render(); },
  going(d) { const s = getL('going'), k = +d.k; SV('going', s.includes(k) ? s.filter(x => x != k) : [...s, k]); toast(s.includes(k) ? 'Removed from your events' : 'Added to your events 🎉'); render(); },
  meetup(d) {
    const e = EV[+d.k], h = ST('hub', Object.keys(HUBS)[0]), j = ST('joined', []);
    if (!j.includes(h)) SV('joined', [...j, h]);
    addPost('Meetup: ' + e[0] + ' – ' + e[1], 'Anyone going to ' + e[3] + ' on ' + fdate(e[2]) + '? Let’s meet up!', true);
    toast('Meetup posted on the ' + h + ' Bulletin Board');
  },
  /* artists / library */
  follow(d) { const f = getL('fol'); SV('fol', f.includes(d.n) ? f.filter(x => x != d.n) : [...f, d.n]); render(); },
  newpl() { newPlaylist(); },
  delpl(d) { if (confirm('Delete this playlist?')) { SV('pls', ST('pls', []).filter(p => p.id != d.id)); location.hash = '#/library/playlists'; } },
  clearhist() { SV('history', []); render(); },
  /* profile */
  ptab(d) { SV('ptab', d.t); render(); },
  ac(d) { SV('ac', d.c); render(); }, bn(d) { SV('bn', +d.k); render(); },
  editme() { const me = ST('me', DEF_ME); modal('Edit profile', `<label class="mu">Display name<input name="n" required maxlength="24" value="${esc(me.name)}"></label><label class="mu">Location<input name="l" maxlength="40" value="${esc(me.loc)}"></label><label class="mu">Bio<textarea name="b" maxlength="160" rows="3">${esc(me.bio)}</textarea></label>`, f => { SV('me', { name: f.get('n').trim() || 'Guest', loc: f.get('l').trim(), bio: f.get('b').trim() }); render(); }); },
  reset() { if (confirm('This clears your likes, playlists, chat, posts and settings on this device.')) { Object.keys(localStorage).filter(k => k.startsWith('bs_')).forEach(k => localStorage.removeItem(k)); location.hash = '#/home'; location.reload(); } }
};
function addPost(title, text, silent) {
  const b = ST('board', {}), h = ST('hub', Object.keys(HUBS)[0]);
  (b[h] = b[h] || []).push({ id: 'u' + Date.now(), u: meName(), title, t: text, ts: Date.now(), v: 0, mine: true });
  SV('board', b); SV('htab', 'board'); if (!silent) toast('Posted!'); if (location.hash == '#/community') render();
}
function chat() {
  const i = $('#ci'); if (!i || i.disabled || !i.value.trim()) return;
  const hub = ST('hub', Object.keys(HUBS)[0]), add = (m) => { const c = ST('chat', {}); c[hub] = [...(c[hub] || []), m].slice(-100); SV('chat', c); if (ST('hub', Object.keys(HUBS)[0]) == hub && $('#msgs')) { const b = $('#msgs'); b.insertAdjacentHTML('beforeend', msgHTML(m)); b.scrollTop = b.scrollHeight; } };
  add({ u: meName(), t: i.value.trim().slice(0, 300), ts: Date.now() }); i.value = '';
  setTimeout(() => add({ u: BOTS[Math.floor(Math.random() * 3)], t: REPLY[Math.floor(Math.random() * REPLY.length)], ts: Date.now() }), 1600);
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { location.hash = '#/' + g.dataset.go; return; }
  const t = e.target.closest('[data-a]'); if (!t || t.disabled) return;
  if (t.tagName == 'A') e.preventDefault();
  const fn = ACT[t.dataset.a]; if (fn) fn(t.dataset);
});
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && e.target.id == 'ci') chat();
  else if (e.key == 'Enter' && e.target.matches('[role=button],[role=link]')) e.target.click();
  else if (e.key == ' ' && !e.target.closest('input,textarea,button,a,[role=button],[role=link],dialog')) { e.preventDefault(); toggle(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.seek != null) { seek(t.value / 1000); t.style.setProperty('--p', t.value / 10 + '%'); }
  if (t.dataset.vol != null) { setVol(t.value / 100); t.style.setProperty('--p', t.value + '%'); }
});
setInterval(() => { if (A.on) prog(); }, 300);   // only the progress bars update while playing

/* ---------- start ---------- */
document.documentElement.style.setProperty('--ac', ST('ac', '#a855f7'));
mini();
render();
