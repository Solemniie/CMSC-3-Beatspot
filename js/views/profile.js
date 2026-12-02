/* Profile page: stats, genre breakdown, customize. Everything is computed from what
   the visitor actually did (plays, follows, playlists...). */
import { esc } from '../utils.js';
import { store, getProfile } from '../store.js';
import { BANNERS, ACCENT_COLORS, GENRE_COLORS } from '../data.js';
import { tracks, playCount } from '../songs.js';
import { shell, listCard, playlistCards } from '../components.js';
import { modal } from '../ui.js';
import { rerender } from '../rerender.js';

function genrePanel(totalPlays) {
  if (!totalPlays) return '<p class="mu">Play some songs and your genre breakdown will show up here.</p>';

  const playsByGenre = {};
  tracks.forEach((track, i) => {
    const genre = track.genre || 'Other';
    playsByGenre[genre] = (playsByGenre[genre] || 0) + playCount(i);
  });
  return Object.entries(playsByGenre).sort((a, b) => b[1] - a[1]).map(([genre, plays], i) => {
    const percent = Math.round((plays / totalPlays) * 100);
    return `
      <div class="bar">
        <span>${esc(genre)}</span>
        <i><u style="width:${percent}%;background:${GENRE_COLORS[i % GENRE_COLORS.length]}"></u></i>
        <span>${percent}%</span>
      </div>`;
  }).join('');
}

function statsTab(totalPlays) {
  const mostPlayed = tracks.map((_, i) => i).filter((i) => playCount(i))
    .sort((a, b) => playCount(b) - playCount(a)).slice(0, 5);
  return `
    <h2 class="subhead">Genre Breakdown</h2>
    <div class="card pad-sm">${genrePanel(totalPlays)}</div>
    <h2 class="subhead gap">Most Played</h2>
    ${listCard(mostPlayed, 'Nothing played yet.')}`;
}

function customizeTab() {
  const accent = store.get('ac', '#a855f7');
  const banner = store.get('bn', 0);
  const accentChips = ACCENT_COLORS.map((color) => `
    <button class="chip" data-a="ac" data-c="${color}" aria-label="Accent ${color}"
            style="${color === accent ? `border-color:${color}` : ''}">
      <i class="dot" style="background:${color}"></i>${color === accent ? 'Selected' : ''}
    </button>`).join('');
  const bannerChips = BANNERS.map((gradient, i) => `
    <button class="chip" data-a="bn" data-k="${i}" aria-label="Banner ${i + 1}"
            style="${i === banner ? 'border-color:var(--ac)' : ''}">
      <i class="swatch" style="background:${gradient}"></i>
    </button>`).join('');
  return `
    <h2 class="subhead">Accent color</h2><div class="chips">${accentChips}</div>
    <h2 class="subhead gap">Banner</h2><div class="chips">${bannerChips}</div>
    <h2 class="subhead gap">Data</h2>
    <button class="chip" data-a="reset">Reset all my BeatSpot data</button>`;
}

export function profileView() {
  const me = getProfile();
  const tab = store.get('ptab', 'stats');
  const playlists = store.get('pls', []);
  const totalPlays = Object.values(store.get('plays', {})).reduce((sum, n) => sum + n, 0);

  const numbers = [
    [store.get('fol', []).length, 'Following'],
    [playlists.length, 'Playlists'],
    [totalPlays, 'Plays'],
    [store.get('going', []).length, 'Concerts']
  ];
  const tabs = [['stats', 'Listening Stats'], ['lists', 'Playlists'], ['cust', 'Customize']];

  let body = customizeTab();
  if (tab === 'stats') body = statsTab(totalPlays);
  else if (tab === 'lists') body = `<h2 class="subhead">Playlists</h2>${playlistCards(playlists)}`;

  return shell('profile', `
    <div class="ban" style="background:${BANNERS[store.get('bn', 0)]}"></div>
    <div class="pro">
      <div class="av pro-av me">${esc(me.name[0].toUpperCase())}</div>
      <div class="grow pro-name">
        <h1>${esc(me.name)}</h1>
        <span class="mu">@${esc(me.name.toLowerCase().replace(/\W/g, '')) || 'guest'} · ${esc(me.loc)}</span>
      </div>
      <button class="chip on" data-a="editme">Edit Profile</button>
    </div>
    <p class="bio">${esc(me.bio)}</p>
    <span class="mu">Joined ${esc(store.get('since', ''))}</span>

    <div class="st">
      ${numbers.map(([value, label]) => `<div class="card"><b>${value}</b><small>${label}</small></div>`).join('')}
    </div>
    <div class="tabs">
      ${tabs.map(([id, label]) => `
        <button class="tab${id === tab ? ' on' : ''}" data-a="ptab" data-t="${id}">${label}</button>`).join('')}
    </div>
    ${body}`);
}

export const actions = {
  ptab: (data) => { store.set('ptab', data.t); rerender(); },
  ac: (data) => { store.set('ac', data.c); rerender(); },
  bn: (data) => { store.set('bn', Number(data.k)); rerender(); },

  editme: () => {
    const me = getProfile();
    modal('Edit profile', `
      <label class="mu">Display name<input name="n" required maxlength="24" value="${esc(me.name)}"></label>
      <label class="mu">Location<input name="l" maxlength="40" value="${esc(me.loc)}"></label>
      <label class="mu">Bio<textarea name="b" maxlength="160" rows="3">${esc(me.bio)}</textarea></label>`,
    (form) => {
      store.set('me', {
        name: form.get('n').trim() || 'Guest',
        loc: form.get('l').trim(),
        bio: form.get('b').trim()
      });
      rerender();
    });
  },

  reset: () => {
    if (!confirm('This clears your likes, playlists, chat, posts and settings on this device.')) return;
    store.clearAll();
    location.hash = '#/home';
    location.reload();
  }
};
