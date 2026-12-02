/* Helpers about songs. The song list itself (TR) comes from tracks.js, plus any
   songs the visitor imported (imports.js adds them to the same list). */
import { $$, formatTime } from './utils.js';
import { store } from './store.js';
import { PALETTE } from './data.js';

export const tracks = TR;

/** A stable id for a song, so likes/history survive if the list order changes. */
export const trackKey = (track) => track.id || track.src || track.t;
export const keyOfIndex = (index) => trackKey(tracks[index]);

export const indexesFromKeys = (keys) =>
  keys.map((key) => tracks.findIndex((track) => trackKey(track) === key)).filter((i) => i > -1);

/* Saved lists of songs: 'liked', 'dl' (downloaded), 'history'. */
export const getList = (name) => store.get(name, []);
export const isInList = (name, index) => getList(name).includes(keyOfIndex(index));

export function toggleInList(name, index) {
  const list = getList(name);
  const key = keyOfIndex(index);
  store.set(name, list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
}

export const playCount = (index) => store.get('plays', {})[keyOfIndex(index)] || 0;

/** CSS background for a song's cover (image if it has one, else its gradient). */
export function coverBackground(index) {
  const track = tracks[index % tracks.length];
  if (track.img) return `url(${encodeURI(track.img)}) center/cover`;
  return `linear-gradient(135deg,${track.g[0]},${track.g[1]})`;
}

export const coverBox = (index, size) =>
  `<div class="cov" style="width:${size}px;height:${size}px;background:${coverBackground(index)}"></div>`;

/* Artists are built automatically from the song list. */
export const artists = [];

export function rebuildArtists() {
  const byName = new Map();
  tracks.forEach((track, index) => {
    if (!byName.has(track.a)) {
      byName.set(track.a, {
        name: track.a,
        genre: track.genre || 'Lofi',
        tracks: [],
        color: PALETTE[byName.size % PALETTE.length],
        bio: (typeof BIOS !== 'undefined' && BIOS[track.a]) || 'Lofi artist featured on BeatSpot.'
      });
    }
    byName.get(track.a).tracks.push(index);
  });
  artists.length = 0;
  artists.push(...byName.values());
}

/** Find out how long a local file is, so lists can show its length. */
export function probeDuration(track) {
  if (!track.src) return;
  const probe = new Audio();
  probe.preload = 'metadata';
  probe.src = track.src;
  probe.onloadedmetadata = () => {
    track.dur = probe.duration;
    $$(`[data-dur="${tracks.indexOf(track)}"]`).forEach((el) => {
      el.textContent = formatTime(probe.duration);
    });
  };
}

rebuildArtists();
