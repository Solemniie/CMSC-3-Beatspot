/* Demo content and settings. Plain data, no logic.
   (The SONG list is in tracks.js, the one file you edit to add music.) */

export const PALETTE = ['#22d3ee', '#a855f7', '#f97316', '#ec4899', '#38bdf8', '#22c55e'];
export const GENRE_COLORS = ['#a855f7', '#22d3ee', '#ec4899', '#f97316', '#22c55e', '#6b6a7e'];
export const ACCENT_COLORS = ['#a855f7', '#22d3ee', '#ec4899', '#f97316'];

export const BANNERS = [
  'linear-gradient(120deg,#3b0764,#be185d,#f97316)',
  'linear-gradient(120deg,#0c4a6e,#0891b2,#22d3ee)',
  'linear-gradient(120deg,#14532d,#16a34a,#a3e635)',
  'linear-gradient(120deg,#1e1b4b,#7c3aed,#ec4899)'
];

export const DEFAULT_PROFILE = {
  name: 'Guest',
  bio: 'Music is the answer. Hoping to find new friends who are music fanatics like me. Rock on!',
  loc: 'Davao City, PH'
};

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: '⌂', href: '#/home', inSidebar: true },
  { id: 'community', label: 'Community', icon: '◎', href: '#/community', inSidebar: true },
  { id: 'concerts', label: 'Concerts', icon: '◈', href: '#/concerts', inSidebar: true },
  { id: 'profile', label: 'Profile', icon: '◉', href: '#/profile', inSidebar: true },
  { id: 'library', label: 'Library', icon: '▤', href: '#/library/liked', inSidebar: false }
];

export const LIBRARY_TABS = [
  { id: 'liked', label: 'Liked Songs' },
  { id: 'playlists', label: 'My Playlists' },
  { id: 'downloaded', label: 'Downloaded' },
  { id: 'history', label: 'History' },
  { id: 'uploads', label: 'My Uploads' }
];

// "Community Picks" on the home page. covers = song numbers used for the 2x2 art.
export const PICKS = [
  { title: 'Study Session Essentials', by: 'Rj Poiroux', count: 74, covers: [0, 1, 2, 3] },
  { title: 'Where Is My Mind', by: 'Fretto', count: 39, covers: [3, 4, 0, 2] },
  { title: 'Winter 2026', by: 'Shylo Popkin', count: 166, covers: [4, 4, 1, 1] }
];

export const BOT_NAMES = ['neonpulse', 'kapeko', 'stellarbeat'];
export const BOT_REPLIES = [
  'Same here!', 'Haha true 😄', 'Adding this to my playlist.',
  'This track never gets old.', 'Study session starts now 📚',
  'Facing finals soon, send help (and more lofi)'
];

export const HUBS = {
  'Midnight Study Club': {
    members: '142K',
    online: 28,
    messages: [
      { user: 'stellarbeat', minutesAgo: 2,
        text: '“Late Night Notes” is basically the sound of 2 a.m. deadlines, in the best way.' },
      { user: 'beanbagjoe', minutesAgo: 5, text: 'pass ba ang project niyo? hahaha' },
      { user: 'neonpulse', minutesAgo: 8,
        text: 'The Rhodes chords on this one hit different when you’re cramming.' },
      { user: 'basslinequeen', minutesAgo: 12,
        text: 'Been using this hub as my study-with-me room since last term. Focus mode unlocked.' }
    ],
    posts: [
      { id: 's1', user: 'BeatSpot Team', hoursAgo: 72, votes: 41,
        title: 'Welcome to Midnight Study Club',
        text: 'Be kind, keep it chill, and share what you’re studying to. Pomodoro sessions every night at 9 PM.' },
      { id: 's2', user: 'stellarbeat', hoursAgo: 20, votes: 17,
        title: 'Exam week playlist swap',
        text: 'Drop your favorite focus tracks in the comments and we’ll compile them.' }
    ]
  },
  'Rainy Day Radio': {
    members: '89K',
    online: 17,
    messages: [
      { user: 'drizzle_dan', minutesAgo: 3,
        text: 'Rainy Window on repeat. Typhoon weather, perfect soundtrack.' },
      { user: 'kapeko', minutesAgo: 9, text: 'who else is listening from Davao?' }
    ],
    posts: [
      { id: 's3', user: 'BeatSpot Team', hoursAgo: 90, votes: 25,
        title: 'Rainy day rules',
        text: 'Share your coziest rainy-day tracks. No spoilers for the thunder.' }
    ]
  },
  'Coffee Beat Crew': {
    members: '54K',
    online: 11,
    messages: [
      { user: 'latte.lena', minutesAgo: 4, text: 'Coffee Steam + a warm mug = my whole Saturday.' }
    ],
    posts: [
      { id: 's4', user: 'latte.lena', hoursAgo: 30, votes: 12,
        title: 'Best café study spots in Davao?',
        text: 'Looking for quiet places with good wifi and good coffee. Recommendations?' }
    ]
  }
};
export const HUB_NAMES = Object.keys(HUBS);
export const DEFAULT_HUB = HUB_NAMES[0];

// Order matters: "I'm going" is saved by position in this list.
export const CONCERTS = [
  { artist: 'Moonlit Keys Live', title: 'Lofi Night Vol. 3', date: '2026-12-06',
    venue: 'SMX Convention Center · Davao City, PH', going: 312, interested: 847,
    tag: 'Lofi', color: '#22d3ee', coverTrack: 0, distance: '10 km' },
  { artist: 'Paper Lanterns', title: 'Rainy Season Sessions', date: '2026-12-13',
    venue: 'Cultural Center · Metro Manila, PH', going: 1284, interested: 3201,
    tag: 'Chillhop', color: '#a855f7', coverTrack: 1, distance: '1000 km' },
  { artist: 'Tea & Tape', title: 'Coffee & Beats Fest', date: '2026-12-20',
    venue: 'Okada Crystal Pavilion · Parañaque, PH', going: 984, interested: 1593,
    tag: 'Jazzhop', color: '#ec4899', coverTrack: 2, distance: '1000 km' },
  { artist: 'Static Bloom', title: 'Winter Ambient Kick-Off', date: '2027-01-16',
    venue: 'Philippine Arena · Bulacan, PH', going: 156, interested: 423,
    tag: 'Ambient', color: '#f97316', coverTrack: 3, distance: '1000 km' }
];
