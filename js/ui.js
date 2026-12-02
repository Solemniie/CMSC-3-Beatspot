/* Things that exist on every page: the mini player, dialogs, and keeping the
   play buttons / progress bars in sync with the player. */
import { $, $$, esc, formatTime } from './utils.js';
import { tracks, coverBox, isInList } from './songs.js';
import * as player from './player.js';
import { rerender } from './rerender.js';

/* ---------- keep the screen in sync with the player ---------- */
export function refreshProgress() {
  const position = player.position();
  const duration = player.durationOf();
  const percent = duration ? (position / duration) * 100 : 0;

  $$('.pgv').forEach((bar) => {
    bar.style.setProperty('--p', `${percent}%`);
    if (document.activeElement !== bar) bar.value = percent * 10;
  });
  $$('.tcur').forEach((el) => { el.textContent = formatTime(position); });
  $$('.trem').forEach((el) => { el.textContent = `-${formatTime(duration - position)}`; });
}

export function refreshControls() {
  const { playing, index, shuffle, repeat } = player.state;
  const started = playing || player.position() > 0;

  $$('[data-pp]').forEach((button) => {
    button.textContent = playing ? '❚❚' : '▶';
    button.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  });
  document.body.classList.toggle('on-air', playing);

  $$('.tr[data-i]').forEach((row) => {
    row.classList.toggle('cur', Number(row.dataset.i) === index && started);
  });
  $$('.sh').forEach((button) => button.classList.toggle('on', shuffle));
  $$('.rp').forEach((button) => button.classList.toggle('on', repeat));
  $$('.hrt').forEach((button) => {
    const songNumber = button.dataset.i !== undefined ? Number(button.dataset.i) : index;
    button.textContent = isInList('liked', songNumber) ? '♥' : '♡';
  });
  refreshProgress();
}

export function renderMiniPlayer() {
  const track = tracks[player.state.index];
  $('#mini').innerHTML = `
    <div class="t" data-go="player" role="link" tabindex="0" aria-label="Open player">
      ${coverBox(player.state.index, 40)}
      <div><b>${esc(track.t)}</b><span class="mu">${esc(track.a)}</span></div>
    </div>
    <input class="pgv pg" type="range" min="0" max="1000" data-seek aria-label="Seek">
    <div class="c">
      <button class="sh" data-a="sh" aria-label="Shuffle">⇄</button>
      <button data-a="prev" aria-label="Previous">⏮</button>
      <button class="pp" data-pp data-a="tog" aria-label="Play">▶</button>
      <button data-a="next" aria-label="Next">⏭</button>
      <button class="rp" data-a="rp" aria-label="Repeat">↻</button>
    </div>
    <div class="k">${track.src ? 'LOCAL FILE' : 'LOSSLESS · 1411 KBPS'}</div>`;
  refreshControls();
}

/* ---------- dialogs (native <dialog>) ---------- */
/** A form dialog. onSave receives the FormData when "Save" is pressed. onSave = null -> info only. */
export function modal(title, bodyHtml, onSave) {
  const dialog = $('#dlg');
  dialog.innerHTML = `
    <form method="dialog">
      <h2>${title}</h2>
      ${bodyHtml}
      <div class="dact">
        ${onSave ? '<button value="x" formnovalidate class="sm">Cancel</button>' : ''}
        <button value="ok" class="big" style="--c:var(--ac)">${onSave ? 'Save' : 'Close'}</button>
      </div>
    </form>`;
  dialog.onclick = (event) => { if (event.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    if (onSave && dialog.returnValue === 'ok') onSave(new FormData(dialog.querySelector('form')));
    dialog.returnValue = '';
  };
  dialog.showModal();
}

/** A simple menu. items = [[label, function], ...] */
export function sheet(title, items) {
  const dialog = $('#dlg');
  const buttons = items.map(([label], i) => `<button class="opt" data-k="${i}">${label}</button>`).join('');
  dialog.innerHTML = `
    <div class="sheet">
      <h2>${esc(title)}</h2>
      ${buttons}
      <button class="opt" data-k="x">Close</button>
    </div>`;
  dialog.onclose = null;
  dialog.onclick = (event) => {
    const button = event.target.closest('button');
    if (event.target === dialog || (button && button.dataset.k === 'x')) return dialog.close();
    if (button) { dialog.close(); items[button.dataset.k][1](); }
  };
  dialog.showModal();
}

/* ---------- buttons that work on every page ---------- */
export const playerActions = {
  row: (data) => player.playIndex(Number(data.i)),
  playall: (data) => {
    const list = data.l.split(',').map(Number);
    player.playIndex(list[0], list, true);
  },
  tog: () => player.toggle(),
  prev: () => player.skip(-1),
  next: () => player.skip(1),
  sh: () => player.toggleShuffle(),
  rp: () => player.toggleRepeat(),
  eq: (data) => { player.setEq(data.n); rerender(); }
};
