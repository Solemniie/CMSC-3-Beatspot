/* Hash router: "#/artist/2" shows the artist page for artist number 2, and so on. */
import { $ } from './utils.js';
import { store } from './store.js';
import { NAV_ITEMS } from './data.js';
import { setRenderer } from './rerender.js';
import { refreshControls } from './ui.js';
import { homeView } from './views/home.js';
import { chartView, artistsView, artistView } from './views/discover.js';
import { communityView, startSync, stopSync } from './views/community.js';
import { concertsView } from './views/concerts.js';
import { profileView } from './views/profile.js';
import { playerView } from './views/player-page.js';
import { libraryView, playlistView } from './library.js';

const ROUTES = {
  home: homeView,
  chart: chartView,
  artists: artistsView,
  artist: artistView,
  community: communityView,
  concerts: concertsView,
  profile: profileView,
  library: libraryView,
  playlist: playlistView,
  player: playerView
};

function renderBottomNav(page) {
  $('#bn').innerHTML = NAV_ITEMS.map((item) => {
    const isActive = page === item.id || (item.id === 'library' && page === 'playlist');
    return `<a class="${isActive ? 'on' : ''}" href="${item.href}"><span>${item.icon}</span>${item.label}</a>`;
  }).join('');
}

/** Draw the page that matches the address bar. */
export function render() {
  const [route, argument] = location.hash.replace('#/', '').split('/');
  const page = ROUTES[route] ? route : 'home';

  $('#v').innerHTML = ROUTES[page](argument);
  renderBottomNav(page);
  document.documentElement.style.setProperty('--ac', store.get('ac', '#a855f7'));

  const messages = $('#msgs');
  if (messages) messages.scrollTop = messages.scrollHeight;

  stopSync();
  if (page === 'community') startSync();

  scrollTo(0, 0);
  refreshControls();
}

setRenderer(render);
