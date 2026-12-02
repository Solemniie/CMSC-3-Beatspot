/* The music engine. Plays either a real file (<audio>) or generated lofi (synth.js),
   both through the same volume + equalizer. Other modules never touch the audio
   directly: they call these functions and listen with onChange / onTrackChange. */
import { toast } from './utils.js';
import { store } from './store.js';
import { tracks, keyOfIndex } from './songs.js';
import { scheduleStep, sixteenth, STEPS_PER_TRACK } from './synth.js';

export const EQ_PRESETS = {
  Flat: [0, 0, 0],
  'Bass Boost': [9, 0, 0],
  Vocal: [-2, 6, 0],
  Treble: [0, 0, 8],
  Custom: [4, -2, 5]
};

const audioElement = new Audio();
audioElement.preload = 'auto';

/** Everything the UI may read. (Change it only through the functions below.) */
export const state = {
  index: 0,            // current song (position in tracks)
  queue: null,         // list of song numbers next/prev should stay inside, or null
  playing: false,
  step: 0,             // position in generated tracks, in 16th notes
  shuffle: false,
  repeat: false,
  volume: 0.8,
  eq: 'Flat',
  routed: false        // true when MP3s go through the equalizer
};

let ctx = null;
const graph = {};      // Web Audio nodes
let nextStepTime = 0;
let schedulerTimer = null;

/* ---------- change notifications ---------- */
const changeListeners = [];
const trackListeners = [];
export const onChange = (fn) => changeListeners.push(fn);         // play/pause/shuffle/...
export const onTrackChange = (fn) => trackListeners.push(fn);     // a different song was loaded
const notify = () => changeListeners.forEach((fn) => fn());
const notifyTrack = () => trackListeners.forEach((fn) => fn());

/* ---------- helpers ---------- */
export const isFileTrack = () => Boolean(tracks[state.index].src);

export function position() {
  if (isFileTrack()) return audioElement.currentTime || 0;
  return state.step * sixteenth(tracks[state.index]);
}

export function durationOf(index = state.index) {
  const track = tracks[index];
  if (!track.src) return STEPS_PER_TRACK * sixteenth(track);
  const isLoaded = index === state.index && Number.isFinite(audioElement.duration);
  return isLoaded ? audioElement.duration : track.dur || 0;
}

/* ---------- Web Audio setup (created on first play: browsers need a click first) ---------- */
function makeFilter(type, frequency, gain) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  if (gain !== undefined) filter.gain.value = gain;
  return filter;
}

function connectChain(...nodes) {
  nodes.reduce((from, to) => { from.connect(to); return to; });
}

function initAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();

  graph.bus = ctx.createGain();
  graph.lowpass = makeFilter('lowpass', 3800);                // the muffled "lofi" tone
  graph.low = makeFilter('lowshelf', 200, 0);                 // equalizer bands
  graph.mid = makeFilter('peaking', 1500, 0);
  graph.high = makeFilter('highshelf', 4000, 0);
  graph.master = ctx.createGain();
  graph.master.gain.value = state.volume;
  connectChain(graph.bus, graph.lowpass, graph.low, graph.mid, graph.high, graph.master, ctx.destination);

  routeFileAudio();
  createNoiseAndHiss();
  audioElement.volume = state.routed ? 1 : state.volume;
}

/** Send MP3 playback through the equalizer. Browsers block this on file:// pages. */
function routeFileAudio() {
  if (location.protocol === 'file:') return;
  try {
    ctx.createMediaElementSource(audioElement).connect(graph.low);
    state.routed = true;
  } catch (error) { /* no equalizer for files, volume still works */ }
}

function createNoiseAndHiss() {
  graph.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = graph.noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const hiss = ctx.createBufferSource();
  hiss.buffer = graph.noise;
  hiss.loop = true;
  graph.hissGain = ctx.createGain();
  graph.hissGain.gain.value = isFileTrack() ? 0 : 0.012;      // vinyl hiss only on generated songs
  connectChain(hiss, makeFilter('highpass', 3500), graph.hissGain, graph.master);
  hiss.start();
}

/* ---------- generated-music scheduler ---------- */
function runScheduler() {
  if (!state.playing || isFileTrack()) return;
  const track = tracks[state.index];
  const audio = { ctx, bus: graph.bus, noise: graph.noise };

  while (nextStepTime < ctx.currentTime + 0.2) {
    scheduleStep(audio, track, state.step, nextStepTime);
    nextStepTime += sixteenth(track);
    state.step++;
    if (state.step >= STEPS_PER_TRACK) { skip(1, true); return; }
  }
}

/* ---------- controls ---------- */
export function loadTrack(index) {
  state.index = (index + tracks.length) % tracks.length;
  state.step = 0;

  const key = keyOfIndex(state.index);
  const plays = store.get('plays', {});
  plays[key] = (plays[key] || 0) + 1;
  store.set('plays', plays);
  store.set('history', [key, ...store.get('history', []).filter((k) => k !== key)].slice(0, 30));

  if (isFileTrack()) {
    audioElement.src = tracks[state.index].src;
  } else {
    audioElement.pause();
    if (ctx) nextStepTime = ctx.currentTime + 0.05;
  }
  if (graph.hissGain) graph.hissGain.gain.value = isFileTrack() ? 0 : 0.012;
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: tracks[state.index].t, artist: tracks[state.index].a
    });
  }
  notifyTrack();
}

export function play() {
  initAudio();
  ctx.resume();
  if (isFileTrack()) {
    audioElement.play().catch(() => toast('Can’t load that file – check the path in tracks.js'));
  } else {
    nextStepTime = ctx.currentTime + 0.05;
    schedulerTimer ||= setInterval(runScheduler, 40);
  }
  state.playing = true;
  notify();
}

export function pause() {
  if (isFileTrack()) audioElement.pause();
  else if (ctx) ctx.suspend();
  state.playing = false;
  notify();
}

export const toggle = () => (state.playing ? pause() : play());

/** Next (direction 1) or previous (-1). auto = the song just ended by itself. */
export function skip(direction, auto = false) {
  const queue = state.queue;
  let target;
  if (auto && state.repeat) target = state.index;
  else if (state.shuffle) target = queue ? queue[Math.floor(Math.random() * queue.length)] : Math.floor(Math.random() * tracks.length);
  else if (queue && queue.includes(state.index)) target = queue[(queue.indexOf(state.index) + direction + queue.length) % queue.length];
  else target = state.index + direction;
  loadTrack(target);
  play();
}

/** Play a song. "list" makes next/prev stay inside that list (a playlist, an artist...). */
export function playIndex(index, list, force = false) {
  if (list) state.queue = list;
  else if (!state.queue || !state.queue.includes(index)) state.queue = null;

  if (!force && index === state.index && position() > 0) { toggle(); return; }
  loadTrack(index);
  play();
}

export function seek(fraction) {
  if (isFileTrack()) {
    if (Number.isFinite(audioElement.duration)) audioElement.currentTime = fraction * audioElement.duration;
    return;
  }
  state.step = Math.floor(fraction * STEPS_PER_TRACK);
  if (ctx) nextStepTime = ctx.currentTime + 0.05;
}

export function setVolume(volume) {
  state.volume = volume;
  if (graph.master) graph.master.gain.value = volume;
  if (!state.routed) audioElement.volume = volume;
}

export function setEq(name) {
  state.eq = name;
  initAudio();
  [graph.low.gain.value, graph.mid.gain.value, graph.high.gain.value] = EQ_PRESETS[name];
}

export const toggleShuffle = () => { state.shuffle = !state.shuffle; notify(); };
export const toggleRepeat = () => { state.repeat = !state.repeat; notify(); };

/** Call right BEFORE removing a song from the list, so playback doesn't point at the wrong one. */
export function prepareForRemoval(index) {
  if (state.index === index) {
    pause();
    state.index = 0;
    audioElement.removeAttribute('src');
  } else if (state.index > index) {
    state.index--;
  }
  state.queue = null;
}

/* ---------- browser events + lock-screen buttons ---------- */
audioElement.onended = () => skip(1, true);
audioElement.onerror = () => {
  if (state.playing && isFileTrack()) toast(`Can’t load “${tracks[state.index].t}” – check the path in tracks.js`);
};
audioElement.onloadedmetadata = notify;

if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', play);
  navigator.mediaSession.setActionHandler('pause', pause);
  navigator.mediaSession.setActionHandler('nexttrack', () => skip(1));
  navigator.mediaSession.setActionHandler('previoustrack', () => skip(-1));
}
