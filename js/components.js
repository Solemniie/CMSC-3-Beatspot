/* Pieces of HTML used by several pages: the page frame, song rows, headers... */
import { esc, formatTime, isOnline } from './utils.js';
import { NAV_ITEMS, LIBRARY_TABS } from './data.js';
import { tracks, coverBox, coverBackground, playCount } from './songs.js';
import { durationOf } from './player.js';

export const sectionHeader = (title, linkHtml = '') =>
  `<div class="sec"><h2>${title}</h2>${linkHtml}</div>`;

/** A clickable text link that goes to another page (#/page). */
export const pageLink = (page, text) =>
  `<a role="link" tabindex="0" data-go="${page}">${text}</a>`;

/** The frame around every page: sidebar, offline banner, footer. `active` highlights the menu. */
export function shell(active, body) {
  const mainLinks = NAV_ITEMS.filter((item) => item.inSidebar).map((item) => `
    <a class="nv${active === item.id ? ' on' : ''}" href="${item.href}">
      <span>${item.icon}</span>${item.label}
    </a>`).join('');

  const libraryLinks = LIBRARY_TABS.map((tab) => `
    <a class="ll${active === `lib-${tab.id}` ? ' on' : ''}" href="#/library/${tab.id}">${tab.label}</a>`).join('');

  return `
    <div class="app">
      <aside aria-label="Sidebar">
        <div class="logo"><i>♫</i><span>Beat<b>Spot</b></span></div>
        <nav aria-label="Main">${mainLinks}</nav>
        <div class="lib">LIBRARY</div>
        ${libraryLinks}
      </aside>
      <main id="main">
        <div class="offline" id="offline"${isOnline() ? ' hidden' : ''}>
          📴 You’re offline – chat and community posting are paused.
          Music, library and playlists still work.
        </div>
        ${body}
        <footer class="foot mu">
          BeatSpot v${APP_VERSION} · <a href="#" data-a="credits">Music credits</a>
        </footer>
      </main>
    </div>`;
}

/** One song in a list. `number` is the rank shown on the left. */
export function trackRow(index, number, hot = false) {
  const track = tracks[index];
  return `
    <div class="tr" data-i="${index}" data-a="row" role="button" tabindex="0">
      ${coverBox(index, 40)}
      <span class="n">${number}</span>
      <div class="m">
        <b>${esc(track.t)}${hot ? '<span class="hot">HOT</span>' : ''}</b>
        <small>${esc(track.a)}</small>
      </div>
      <div class="r">
        <span data-dur="${index}">${formatTime(durationOf(index))}</span><br>${playCount(index)} plays
      </div>
      <button class="ib hrt" data-a="like" data-i="${index}" aria-label="Like"></button>
      <button class="ib" data-a="menu" data-i="${index}" aria-label="More options">⋯</button>
    </div>`;
}

/** A card with a list of songs (or a friendly message when the list is empty). */
export function listCard(list, emptyMessage) {
  if (!list.length) return `<div class="card"><p class="mu pad">${emptyMessage}</p></div>`;
  return `<div class="card">${list.map((index, i) => trackRow(index, i + 1)).join('')}</div>`;
}

export const playAllButton = (list) =>
  list.length ? `<button class="chip on" data-a="playall" data-l="${list}">▶ Play all</button>` : '';

export const artistCard = (artist, number) => `
  <div class="art" role="link" tabindex="0" data-go="artist/${number}">
    <div class="ring" style="--c:${artist.color}">
      <div style="background:${coverBackground(artist.tracks[0])}"></div>
    </div>
    ${esc(artist.name)}<small>${esc(artist.genre)}</small>
  </div>`;

export function playlistCards(playlists) {
  if (!playlists.length) {
    return `<div class="card"><p class="mu pad">
      No playlists yet. Create one, then use ⋯ on any song → Add to playlist.</p></div>`;
  }
  const cards = playlists.map((playlist) => `
    <a class="card plc" href="#/playlist/${playlist.id}">
      <b>${esc(playlist.name)}</b><span class="mu">${playlist.keys.length} tracks</span>
    </a>`).join('');
  return `<div class="chips wide-gap">${cards}</div>`;
}
