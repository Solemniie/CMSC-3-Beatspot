/* Trending chart, artist list and artist pages. */
import { esc } from '../utils.js';
import { store } from '../store.js';
import { CONCERTS } from '../data.js';
import { tracks, artists, playCount, coverBackground } from '../songs.js';
import { shell, sectionHeader, trackRow, playAllButton, artistCard } from '../components.js';
import { rerender } from '../rerender.js';
import { concertCard } from './concerts.js';

export function chartView() {
  const ranked = tracks.map((_, i) => i).sort((a, b) => playCount(b) - playCount(a) || a - b);
  return shell('home', `
    <div class="hd">
      <div><small><a href="#/home">‹ Home</a></small><h1>Trending Chart</h1></div>
      ${playAllButton(ranked)}
    </div>
    <div class="card">${ranked.map((index, i) => trackRow(index, i + 1, tracks[index].hot)).join('')}</div>`);
}

export function artistsView() {
  return shell('home', `
    <div class="hd">
      <div><small><a href="#/home">‹ Home</a></small><h1>Artists</h1></div>
    </div>
    <div class="row row-wrap">${artists.map(artistCard).join('')}</div>`);
}

export function artistView(number) {
  const artist = artists[Number(number)];
  if (!artist) return artistsView();

  const isFollowing = store.get('fol', []).includes(artist.name);
  const shows = CONCERTS.filter((c) => c.artist.toLowerCase().startsWith(artist.name.toLowerCase()));

  return shell('home', `
    <div class="ban" style="background:${coverBackground(artist.tracks[0])}"></div>
    <div class="pro">
      <div class="av pro-av">${esc(artist.name[0])}</div>
      <div class="grow pro-name">
        <h1>${esc(artist.name)}</h1>
        <span class="mu">${esc(artist.genre)} · ${artist.tracks.length} tracks</span>
      </div>
      <button class="chip${isFollowing ? ' on' : ''}" data-a="follow" data-n="${esc(artist.name)}">
        ${isFollowing ? 'Following ✓' : 'Follow'}
      </button>
    </div>
    <p class="bio">${esc(artist.bio)}</p>
    ${playAllButton(artist.tracks)}
    ${sectionHeader('Tracks')}
    <div class="card">${artist.tracks.map((index, i) => trackRow(index, i + 1)).join('')}</div>
    ${shows.length ? sectionHeader('Upcoming shows') + shows.map(concertCard).join('') : ''}`);
}

export const actions = {
  follow: (data) => {
    const following = store.get('fol', []);
    store.set('fol', following.includes(data.n)
      ? following.filter((name) => name !== data.n)
      : [...following, data.n]);
    rerender();
  }
};
