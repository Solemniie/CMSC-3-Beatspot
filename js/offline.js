/* Offline support + version lock (the worker itself is sw.js). */
import { $, toast, isOnline } from './utils.js';
import { rerender } from './rerender.js';

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  /** A new version is waiting: show the "Update now" bar. Nothing changes until it is pressed. */
  const offerUpdate = (worker) => {
    const bar = $('#update');
    bar.hidden = false;
    bar.querySelector('button').onclick = () => worker.postMessage('SKIP_WAITING');
  };

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((registration) => {
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);

    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state !== 'installed') return;
        if (navigator.serviceWorker.controller) offerUpdate(worker);
        else toast('Ready to use offline ✓');
      });
    });
  }).catch(() => { /* no service worker: the site still works online */ });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();                                // the new version took over
  });
}

/** Show/hide the offline banner and lock community features when the connection changes. */
export function watchConnection() {
  const onChange = () => {
    const banner = $('#offline');
    if (banner) banner.hidden = isOnline();
    toast(isOnline() ? 'Back online' : 'You’re offline – community features paused');
    if (location.hash === '#/community') rerender();
  };
  addEventListener('online', onChange);
  addEventListener('offline', onChange);
}
