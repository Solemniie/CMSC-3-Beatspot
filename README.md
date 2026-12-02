# BeatSpot v2.2

Guest-only music site: generated lofi + your own MP3s, community chat/board, offline mode.

## Tech used
**No frameworks, no libraries, no build step.** Plain JavaScript split into ES modules.
Browser features used: Web Audio API, `<audio>`, Media Session, localStorage, IndexedDB,
Service Worker + Cache API, `<dialog>`, `fetch()`.
Optional outside service: Supabase (hosted database) for shared chat. Fonts: Google Fonts.

## Running it  (important change in v2.2)
ES modules do **not** work when you double-click `index.html`. Use **Live Server** in VS Code
(right-click `index.html` → Open with Live Server) or deploy to GitHub Pages / Netlify.

## Where things are
```
index.html          page shell
style.css           all styling
tracks.js           THE SONG LIST - edit this to add music
config.js           APP_VERSION + backend keys
sw.js               offline + version lock (list every js file in CORE when you add one)
supabase.sql        database setup for the backend
js/
  main.js           start-up: connects everything
  router.js         which page to show (#/home, #/artist/2 ...)
  data.js           demo content (hubs, concerts, picks, colours)
  store.js          saving settings in the browser
  songs.js          song helpers (covers, artists, liked lists)
  synth.js          generated lofi music
  player.js         music engine (play, pause, skip, equalizer)
  ui.js             mini player, dialogs, play-button syncing
  components.js     HTML used on several pages (page frame, song row...)
  actions.js        one click/keyboard listener for the whole app
  imports.js        songs visitors import (My Uploads)
  uploads.js        IndexedDB storage for those songs
  song-dialogs.js   the ... menu, downloads, credits
  library.js        Liked / Playlists / Downloaded / History
  backend.js        shared chat + board (optional)
  offline.js        service worker + online/offline banner
  rerender.js       lets any file ask "redraw the page"
  views/            ONE FILE PER PAGE: home, discover (chart/artists),
                    community, concerts, profile, player-page
```
To change a page, open its file in `js/views/`. To change what a button does, find its
`data-a="name"` in the page file and look at that file's `actions` object at the bottom.

## Adding music, offline, backend
Add songs in `tracks.js`; **bump `APP_VERSION` in `config.js` on every deploy**;
backend = run `supabase.sql`, then put the URL + anon key in `config.js`.
Visitors can import their own songs under Library → My Uploads (saved in their browser only).

## If you add a new .js file
Add it to the `CORE` list in `sw.js` so it also works offline.
