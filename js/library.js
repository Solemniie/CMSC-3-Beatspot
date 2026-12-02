/* Library: Liked Songs, My Playlists, Downloaded, History, My Uploads. */
import { esc } from './utils.js';
import { store } from './store.js';
import { LIBRARY_TABS } from './data.js';
import { tracks, getList, indexesFromKeys, keyOfIndex } from './songs.js';
import { shell, listCard, playAllButton, playlistCards } from './components.js';
import { modal, sheet } from './ui.js';
import { toast } from './utils.js';
import { rerender } from './rerender.js';
import { uploadsPanel } from './imports.js';

const isLibraryPage = () => location.hash.startsWith('#/library') || location.hash.startsWith('#/playlist');

const EMPTY_MESSAGES = {
  liked: 'Tap ♡ on any song to save it here.',
  downloaded: 'Songs you download show up here. (Needs local MP3s – see tracks.js.)',
  history: 'Songs you play will appear here.'
};

function tabContent(tab) {
  if (tab === 'uploads') {
    const uploaded = tracks.map((t, i) => (t.upload ? i : -1)).filter((i) => i > -1);
    return uploadsPanel(uploaded);
  }
  if (tab === 'playlists') {
    return `<div class="mb"><button class="chip on" data-a="newpl">＋ New playlist</button></div>
            ${playlistCards(store.get('pls', []))}`;
  }
  const list = indexesFromKeys(getList(tab === 'downloaded' ? 'dl' : tab));
  const clearButton = tab === 'history' && list.length
    ? '<button class="chip" data-a="clearhist">Clear history</button>' : '';
  return `<div class="mb spread-left">${playAllButton(list)}${clearButton}</div>
          ${listCard(list, EMPTY_MESSAGES[tab])}`;
}

export function libraryView(tab) {
  const current = LIBRARY_TABS.find((t) => t.id === tab) || LIBRARY_TABS[0];
  const chips = LIBRARY_TABS.map((t) =>
    `<a class="chip${t.id === current.id ? ' on' : ''}" href="#/library/${t.id}">${t.label}</a>`).join('');
  return shell(`lib-${current.id}`, `
    <div class="hd"><h1>${current.label}</h1></div>
    <div class="chips">${chips}</div>
    ${tabContent(current.id)}`);
}

export function playlistView(id) {
  const playlist = store.get('pls', []).find((p) => p.id === id);
  if (!playlist) return libraryView('playlists');
  const list = indexesFromKeys(playlist.keys);
  return shell('lib-playlists', `
    <div class="hd">
      <div><small><a href="#/library/playlists">‹ My Playlists</a></small><h1>${esc(playlist.name)}</h1></div>
      <div class="spread-left">
        ${playAllButton(list)}
        <button class="chip" data-a="delpl" data-id="${playlist.id}">Delete</button>
      </div>
    </div>
    ${listCard(list, 'Empty playlist. Use ⋯ on any song → Add to playlist.')}`);
}

/* ---------- creating playlists / adding songs (also used by the ⋯ song menu) ---------- */
export function newPlaylist(songNumber) {
  modal('New playlist',
    '<input name="n" required maxlength="30" placeholder="Playlist name" autofocus>',
    (form) => {
      const playlists = store.get('pls', []);
      playlists.push({
        id: `p${Date.now()}`,
        name: form.get('n').trim(),
        keys: songNumber !== undefined ? [keyOfIndex(songNumber)] : []
      });
      store.set('pls', playlists);
      toast('Playlist created');
      if (isLibraryPage()) rerender();
    });
}

export function pickPlaylist(songNumber) {
  const playlists = store.get('pls', []);
  const key = keyOfIndex(songNumber);
  const choices = playlists.map((playlist) => [esc(playlist.name), () => {
    if (!playlist.keys.includes(key)) playlist.keys.push(key);
    store.set('pls', playlists);
    toast(`Added to “${playlist.name}”`);
  }]);
  sheet('Add to playlist', [...choices, ['＋ New playlist', () => newPlaylist(songNumber)]]);
}

export { isLibraryPage };

export const actions = {
  newpl: () => newPlaylist(),
  delpl: (data) => {
    if (!confirm('Delete this playlist?')) return;
    store.set('pls', store.get('pls', []).filter((p) => p.id !== data.id));
    location.hash = '#/library/playlists';
  },
  clearhist: () => { store.set('history', []); rerender(); }
};
