/* Home page. */
import { esc } from '../utils.js';
import { getProfile } from '../store.js';
import { PICKS, CONCERTS } from '../data.js';
import { formatDate } from '../utils.js';
import { tracks, artists, coverBackground, coverBox } from '../songs.js';
import { shell, sectionHeader, pageLink, artistCard, trackRow } from '../components.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  return hour < 18 ? 'Good afternoon,' : 'Good evening,';
}

const picksHtml = () => PICKS.map((pick) => `
  <div class="pk" data-a="row" data-i="${pick.covers[0] % tracks.length}" role="button" tabindex="0">
    <div class="g">
      ${pick.covers.map((i) => `<div style="background:${coverBackground(i)}"></div>`).join('')}
    </div>
    <b>${pick.title}</b>
    <span class="mu">by ${pick.by} · ${pick.count} tracks</span>
  </div>`).join('');

export function homeView() {
  const { name } = getProfile();
  const nextConcert = CONCERTS[0];
  const trending = tracks.slice(0, 5)
    .map((track, i) => trackRow(i, i + 1, track.hot)).join('');

  return shell('home', `
    <div class="hd">
      <div><small>${greeting()}</small><h1>${esc(name)}</h1></div>
      <div class="av" data-go="profile" role="link" tabindex="0" aria-label="Profile">
        ${esc(name[0].toUpperCase())}
      </div>
    </div>

    <div class="hero">
      <span class="tag">● LIVE HUB</span>
      <h2>Midnight Study Club is buzzing right now</h2>
      <button class="btn" data-a="joinhero">Join →</button>
    </div>

    ${sectionHeader('Featured Artists', pageLink('artists', 'See all'))}
    <div class="row">${artists.slice(0, 4).map(artistCard).join('')}</div>

    ${sectionHeader('Trending Now', pageLink('chart', 'View chart'))}
    <div class="card">${trending}</div>

    ${sectionHeader('Community Picks', pageLink('community', 'Explore'))}
    <div class="row">${picksHtml()}</div>

    <div class="card up" data-go="concerts" role="link" tabindex="0">
      ${coverBox(nextConcert.coverTrack, 48)}
      <div class="grow">
        <small>UPCOMING NEAR YOU</small>
        <div class="sf up-title">${esc(nextConcert.artist)}</div>
        <span class="mu">${formatDate(nextConcert.date)} · ${esc(nextConcert.venue)}</span>
      </div>
      <span class="accent">→</span>
    </div>`);
}
