/* One listener for the whole app. Any element with data-a="name" runs the function
   called "name" that a feature registered; any element with data-go="page" navigates. */
import { $ } from './utils.js';
import * as player from './player.js';

const registry = {};

/** Each feature file exports an `actions` object; main.js registers them here. */
export const registerActions = (actions) => Object.assign(registry, actions);

document.addEventListener('click', (event) => {
  const goTarget = event.target.closest('[data-go]');
  if (goTarget) { location.hash = `#/${goTarget.dataset.go}`; return; }

  const target = event.target.closest('[data-a]');
  if (!target || target.disabled) return;
  if (target.tagName === 'A') event.preventDefault();
  const action = registry[target.dataset.a];
  if (action) action(target.dataset);
});

document.addEventListener('keydown', (event) => {
  const isButtonLike = event.target.matches('[role=button],[role=link]');
  if (event.key === 'Enter' && event.target.id === 'ci') registry.send();
  else if (event.key === 'Enter' && isButtonLike) event.target.click();
  else if (event.key === ' ' && !event.target.closest('input,textarea,button,a,[role=button],[role=link],dialog')) {
    event.preventDefault();                           // Space = play / pause
    player.toggle();
  }
});

document.addEventListener('input', (event) => {
  const input = event.target;
  if (input.dataset.seek !== undefined) {
    player.seek(input.value / 1000);
    input.style.setProperty('--p', `${input.value / 10}%`);
  }
  if (input.dataset.vol !== undefined) {
    player.setVolume(input.value / 100);
    input.style.setProperty('--p', `${input.value}%`);
  }
});

/** Hidden <input type=file data-upload> (My Uploads page). */
export function onFilesChosen(handler) {
  document.addEventListener('change', (event) => {
    if (event.target.dataset.upload === undefined) return;
    handler([...event.target.files]);
    event.target.value = '';
  });
}
