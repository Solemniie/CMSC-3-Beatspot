/* Saves things in the visitor's own browser (localStorage). Every key starts with "bs_". */
import { DEFAULT_PROFILE, DEFAULT_HUB } from './data.js';

const PREFIX = 'bs_';

export const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (error) { /* storage full or blocked: ignore */ }
  },
  clearAll() {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  }
};

export const getProfile = () => store.get('me', DEFAULT_PROFILE);
export const getHub = () => store.get('hub', DEFAULT_HUB);
