# BeatSpot (guest-only build)

No login, no backend. Everything a visitor does (likes, playlists, chat, bulletin posts,
profile edits) is saved in **their own browser** (localStorage).

## Files
| File | What it does |
|---|---|
| `index.html` | The page shell |
| `style.css` | All styling |
| `tracks.js` | **The song list – the only file you edit to add music** |
| `app.js` | All the logic (player, pages, features) |
| `assets/music/` | Put your MP3s here |
| `assets/covers/` | Optional cover images |

## Adding local royalty-free music
1. Download tracks (see sources below) and put the `.mp3` files in `assets/music/`.
   **Use simple file names with no spaces**, e.g. `rainy-day.mp3`.
2. Open `tracks.js` and add an entry to the `TR` list:
   ```js
   {
     t: 'Rainy Day',
     a: 'Artist Name',
     genre: 'Lofi Chill',
     g: ['#7c3aed', '#0ea5e9'],            // gradient shown when there is no cover
     src: 'assets/music/rainy-day.mp3',
     img: 'assets/covers/rainy-day.jpg',   // optional
     credit: '“Rainy Day” by Artist Name – Pixabay License'
   },
   ```
3. Save and refresh. Artists, chart, library, history and profile stats update automatically.
   Delete the generated demo entries (the ones with `bpm`) when you no longer want them.

### Where to get royalty-free lofi
- **Pixabay Music** – free, no attribution required (check each track's license)
- **Free Music Archive** – filter by Creative Commons license
- **Chosic** / **Uppbeat** – many lofi tracks, some require credit
- Always keep a note of each track's license. For CC-BY tracks you MUST credit the artist:
  put it in the `credit:` field and it appears under **Music credits** (bottom of every page).

## Running it
- Use the **Live Server** extension in VS Code ("Go Live"), or deploy to Netlify / GitHub Pages.
- Opening `index.html` by double-click also works, BUT browsers disable the equalizer for MP3s on
  `file://` pages. Everything else works.
- Keep MP3s reasonably small (3–5 MB each, 128 kbps is fine) so the site loads fast.

## Still not built (ideas for later)
Real accounts / shared chat (needs a backend), search, remove-from-playlist button,
drag-and-drop queue.
