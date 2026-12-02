/* BeatSpot entry point: connects the pieces and starts the app.

   TECH USED: plain JavaScript (ES modules). NO frameworks, NO libraries, NO build step.
   Browser features: Web Audio, <audio>, Media Session, localStorage, IndexedDB,
   Service Worker, <dialog>, fetch().

   Folder guide
     js/data.js        demo content            js/player.js     music engine
     js/store.js       saved settings          js/synth.js      generated lofi
     js/songs.js       song helpers            js/ui.js         mini player + dialogs
     js/components.js  shared HTML pieces      js/router.js     page switching
     js/views/*.js     one file per page       js/imports.js    visitor-imported songs
     js/backend.js     shared chat (optional)  js/offline.js    offline + updates */
import { store } from './store.js';
import { tracks, probeDuration } from './songs.js';
import * as player from './player.js';
import { renderMiniPlayer, refreshControls, refreshProgress, playerActions } from './ui.js';
import { registerActions, onFilesChosen } from './actions.js';
import { render } from './router.js';
import { loadUploads, importFiles } from './imports.js';
import { registerServiceWorker, watchConnection } from './offline.js';

import { actions as songDialogActions } from './song-dialogs.js';
import { actions as libraryActions } from './library.js';
import { actions as communityActions } from './views/community.js';
import { actions as concertActions } from './views/concerts.js';
import { actions as discoverActions } from './views/discover.js';
import { actions as profileActions } from './views/profile.js';
import { actions as playerPageActions } from './views/player-page.js';

// Every data-a="name" button in the HTML calls a function registered here.
[playerActions, songDialogActions, libraryActions, communityActions,
 concertActions, discoverActions, profileActions, playerPageActions].forEach(registerActions);

if (!store.get('since')) {
  store.set('since', new Date().toLocaleString('en', { month: 'long', year: 'numeric' }));
}

// Keep the screen in sync with the player.
player.onChange(refreshControls);
player.onTrackChange(() => {
  renderMiniPlayer();
  if (location.hash === '#/player') render();
});
setInterval(() => { if (player.state.playing) refreshProgress(); }, 300);

tracks.forEach(probeDuration);
addEventListener('hashchange', render);
onFilesChosen(importFiles);

// Start.
renderMiniPlayer();
render();
loadUploads().then(() => {                       // songs imported on earlier visits
  if (tracks.some((track) => track.upload)) { renderMiniPlayer(); render(); }
});
registerServiceWorker();
watchConnection();
