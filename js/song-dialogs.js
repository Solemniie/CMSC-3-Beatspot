/* The ⋯ menu on a song, likes, downloads, and the "Music credits" dialog. */
import { esc, toast } from './utils.js';
import { tracks, isInList, toggleInList } from './songs.js';
import * as player from './player.js';
import { modal, sheet, refreshControls } from './ui.js';
import { rerender } from './rerender.js';
import { pickPlaylist, isLibraryPage } from './library.js';
import { editUpload, removeUpload } from './imports.js';

function download(index) {
  const track = tracks[index];
  if (!track.src) {
    toast('Generated demo songs have no file. Add MP3s in tracks.js to enable downloads.');
    return;
  }
  const link = document.createElement('a');
  link.href = track.src;
  link.download = track.fname || `${track.t}.mp3`;
  link.click();
  if (!isInList('dl', index)) toggleInList('dl', index);
  toast(`Downloading “${track.t}”`);
}

function like(index) {
  toggleInList('liked', index);
  refreshControls();
  if (isLibraryPage()) rerender();
}

function songMenu(index) {
  const isLiked = isInList('liked', index);
  const items = [
    [isLiked ? '♥ Remove from Liked Songs' : '♡ Add to Liked Songs', () => like(index)],
    ['＋ Add to playlist', () => pickPlaylist(index)],
    ['⬇ Download', () => download(index)]
  ];
  if (tracks[index].upload) {
    items.push(['✎ Edit details', () => editUpload(index)]);
    items.push(['🗑 Remove from this device', () => removeUpload(index)]);
  }
  sheet(tracks[index].t, items);
}

function showCredits() {
  const credits = tracks.filter((t) => t.src && t.credit && !t.upload)
    .map((t) => `<p class="credit">${esc(t.credit)}</p>`).join('');
  modal('Music credits', `<div class="credits">${credits || `
    <p class="mu">Demo beats are generated live by BeatSpot (original, royalty-free).
    Credits for imported songs appear here – add a “credit” line in tracks.js.</p>`}</div>`);
}

// data.i is set on song rows; the player page's buttons have none, so they mean "the current song".
const songOf = (data) => (data.i !== undefined ? Number(data.i) : player.state.index);

export const actions = {
  like: (data) => like(songOf(data)),
  menu: (data) => songMenu(songOf(data)),
  credits: showCredits
};
