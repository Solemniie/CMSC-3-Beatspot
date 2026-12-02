/* Small helpers used by every module. */

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Make user-typed text safe to put inside HTML. */
export const esc = (text) => String(text).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

/** 125 -> "2:05" */
export function formatTime(seconds) {
  const total = Math.max(0, Math.round(seconds) || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** "2026-12-06" -> "Dec 6, 2026" */
export function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00`).toLocaleDateString('en', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

/** A timestamp -> "5m ago" */
export function timeAgo(timestamp) {
  const minutes = Math.round((Date.now() - timestamp) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}

export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    return (char === 'x' ? random : (random & 3) | 8).toString(16);
  });
}

export const isOnline = () => navigator.onLine;

let toastTimer;
/** Show a short message at the bottom of the screen. */
export function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.classList.add('s');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('s'), 2200);
}
