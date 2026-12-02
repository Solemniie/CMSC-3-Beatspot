/* Songs the visitor imports ("My Uploads"). They are stored in the browser (uploads.js)
   and added to the same song list as tracks.js, so they behave like any other song. */
import { toast, esc } from './utils.js';
import { Uploads } from './uploads.js';
import { tracks, rebuildArtists, probeDuration } from './songs.js';
import * as player from './player.js';
import { modal, renderMiniPlayer } from './ui.js';
import { rerender } from './rerender.js';
import { listCard, playAllButton } from './components.js';

const MAX_MB = 40;
const AUDIO_FILE_NAME = /\.(mp3|ogg|wav|m4a|flac|aac|opus)$/i;

/** A colourful gradient picked from the song's name. */
function gradientFor(name) {
  let hue = 0;
  for (const char of name) hue = (hue * 31 + char.charCodeAt(0)) % 360;
  return [`hsl(${hue} 70% 55%)`, `hsl(${(hue + 60) % 360} 70% 32%)`];
}

/** Turn a saved record into a song and add it to the list. */
function addUploadedTrack(record) {
  const track = {
    t: record.title, a: record.artist, genre: record.genre,
    g: gradientFor(record.title),
    src: URL.createObjectURL(record.blob),
    id: `up:${record.id}`, upload: true, fname: record.fname
  };
  tracks.push(track);
  probeDuration(track);
}

/** Called once at startup: bring back everything the visitor imported earlier. */
export async function loadUploads() {
  try {
    const records = await Uploads.all();
    records.sort((a, b) => a.added - b.added).forEach(addUploadedTrack);
  } catch (error) { /* IndexedDB blocked (private mode): ignore */ }
  rebuildArtists();
}

export async function importFiles(files) {
  let imported = 0;
  for (const file of files) {
    if (!file.type.startsWith('audio/') && !AUDIO_FILE_NAME.test(file.name)) {
      toast(`Skipped ${file.name} (not an audio file)`);
      continue;
    }
    if (file.size > MAX_MB * 1048576) {
      toast(`${file.name} is over ${MAX_MB} MB`);
      continue;
    }
    const record = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Untitled',
      artist: 'My Uploads', genre: 'Lofi Chill',
      fname: file.name, blob: file, added: Date.now()
    };
    try {
      await Uploads.save(record);
      addUploadedTrack(record);
      imported++;
    } catch (error) {
      toast(`Couldn’t save ${file.name} (storage full?)`);
    }
  }
  if (!imported) return;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  rebuildArtists();
  toast(`${imported} song${imported > 1 ? 's' : ''} imported 🎶`);
  rerender();
}

export async function removeUpload(index) {
  if (tracks.length <= 1) return toast('Keep at least one song');
  const track = tracks[index];
  try { await Uploads.remove(track.id.slice(3)); } catch (error) { /* ignore */ }
  player.prepareForRemoval(index);
  URL.revokeObjectURL(track.src);
  tracks.splice(index, 1);
  rebuildArtists();
  renderMiniPlayer();
  rerender();
  toast('Removed from this device');
}

export function editUpload(index) {
  const track = tracks[index];
  modal('Edit song', `
    <label class="mu">Title<input name="t" required maxlength="60" value="${esc(track.t)}"></label>
    <label class="mu">Artist<input name="a" required maxlength="40" value="${esc(track.a)}"></label>
    <label class="mu">Genre<input name="g" maxlength="24" value="${esc(track.genre)}"></label>`,
  async (form) => {
    track.t = form.get('t').trim() || track.t;
    track.a = form.get('a').trim() || track.a;
    track.genre = form.get('g').trim() || 'Lofi Chill';
    try {
      const records = await Uploads.all();
      const record = records.find((r) => `up:${r.id}` === track.id);
      if (record) {
        Object.assign(record, { title: track.t, artist: track.a, genre: track.genre });
        await Uploads.save(record);
      }
    } catch (error) { /* ignore */ }
    rebuildArtists();
    renderMiniPlayer();
    rerender();
  });
}

/** The "My Uploads" tab content. */
export const uploadsPanel = (list) => `
  <div class="card pad mb">
    <p>Import your own songs (MP3, OGG, WAV, M4A…). They’re saved <b>only on this device</b>
       – nothing is uploaded to a server – and they keep working offline.</p>
    <p class="mu note">Only import music you own or have the right to use.</p>
    <label class="chip on file-btn">＋ Import songs
      <input type="file" multiple accept="audio/*,.mp3,.ogg,.wav,.m4a,.flac" data-upload hidden>
    </label>
  </div>
  ${playAllButton(list)}
  ${listCard(list, 'No imported songs yet.')}`;
