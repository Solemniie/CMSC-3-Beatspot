/* The full-screen player page: disc, seek bar, volume, equalizer, lyrics, queue. */
import { esc } from '../utils.js';
import { store } from '../store.js';
import { tracks, coverBackground } from '../songs.js';
import * as player from '../player.js';
import { shell, trackRow } from '../components.js';
import { rerender } from '../rerender.js';

const TABS = ['Player', 'Lyrics', 'Queue'];

function controlsPanel() {
  const volume = player.state.volume * 100;
  const needsServer = player.isFileTrack() && location.protocol === 'file:';
  const eqChips = Object.keys(player.EQ_PRESETS).map((name) => `
    <button class="chip${name === player.state.eq ? ' on' : ''}" data-a="eq" data-n="${name}">${name}</button>`).join('');

  return `
    <input class="pgv" type="range" min="0" max="1000" data-seek aria-label="Seek">
    <div class="spread mu"><span class="tcur"></span><span class="trem"></span></div>
    <div class="ctl">
      <button class="sh" data-a="sh" aria-label="Shuffle">⇄</button>
      <button data-a="prev" aria-label="Previous">⏮</button>
      <button class="pp" data-pp data-a="tog" aria-label="Play">▶</button>
      <button data-a="next" aria-label="Next">⏭</button>
      <button class="rp" data-a="rp" aria-label="Repeat">↻</button>
    </div>
    <div class="volume mu">
      🔈<input type="range" min="0" max="100" value="${volume}" style="--p:${volume}%" data-vol aria-label="Volume">🔊
    </div>
    <div class="chips eq-chips">${eqChips}</div>
    ${needsServer ? '<p class="mu">The equalizer needs the site to run on a web server (Live Server or hosting) for MP3 songs.</p>' : ''}`;
}

const lyricsPanel = (track) => `
  <div class="card pad center">
    ${track.lyrics
      ? `<p class="lyrics">${esc(track.lyrics)}</p>`
      : '<p class="sf big-note">♪ Instrumental ♪</p><p class="mu">No lyrics for this song.</p>'}
  </div>`;

function queuePanel() {
  const queue = player.state.queue || tracks.map((_, i) => i);
  return `<div class="card">${queue.map((index, i) => trackRow(index, i + 1)).join('')}</div>`;
}

export function playerView() {
  const index = player.state.index;
  const track = tracks[index];
  const tab = store.get('pt', 'Player');
  const disc = track.img
    ? coverBackground(index)
    : `radial-gradient(circle at 35% 30%,${track.g[0]},${track.g[1]} 70%)`;

  let panel = controlsPanel();
  if (tab === 'Lyrics') panel = lyricsPanel(track);
  else if (tab === 'Queue') panel = queuePanel();

  return shell('player', `
    <div class="hd">
      <a class="mu" href="#/home">‹ Home</a>
      <span class="lb">${track.src ? 'LOCAL FILE' : 'LOSSLESS · 1411 KBPS'}</span>
      <button class="ib" data-a="menu" aria-label="More options">⋯</button>
    </div>
    <div class="pl"><div class="disc" style="background:${disc}"></div></div>
    <div class="spread">
      <div><h1 class="now-title">${esc(track.t)}</h1><span class="mu">${esc(track.a)}</span></div>
      <button class="hrt heart" data-a="like" aria-label="Like"></button>
    </div>
    <div class="seg">
      ${TABS.map((name) => `<button class="${name === tab ? 'on' : ''}" data-a="pt" data-t="${name}">${name}</button>`).join('')}
    </div>
    ${panel}`);
}

export const actions = {
  pt: (data) => { store.set('pt', data.t); rerender(); }
};
