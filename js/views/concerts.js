/* Concerts & events: list or calendar view, "I'm going", meetups. */
import { esc, toast, formatDate } from '../utils.js';
import { store, getHub } from '../store.js';
import { CONCERTS, DEFAULT_HUB } from '../data.js';
import { coverBackground } from '../songs.js';
import { shell } from '../components.js';
import { rerender } from '../rerender.js';
import { addPost, blockedWhileOffline } from './community.js';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const monthLabel = (yearMonth) =>
  new Date(`${yearMonth}-01T00:00`).toLocaleString('en', { month: 'short', year: 'numeric' });

export function concertCard(concert) {
  const number = CONCERTS.indexOf(concert);
  const isGoing = store.get('going', []).includes(number);
  const goingCount = concert.going + (isGoing ? 1 : 0);
  return `
    <div class="card ev">
      <div class="im" style="background:${coverBackground(concert.coverTrack)}">
        <span class="chip ev-dist">📍 ${concert.distance}</span>
        <span class="chip ev-tag" style="color:${concert.color}">${concert.tag}</span>
      </div>
      <div class="bd">
        <h2>${esc(concert.artist)}</h2>
        <div class="ev-title" style="color:${concert.color}">${esc(concert.title)}</div>
        <div>${formatDate(concert.date)}</div>
        <div class="mu">${esc(concert.venue)}</div>
        <div class="mu ev-count">
          <span class="tick">✓</span> ${goingCount} going &nbsp; ${concert.interested} interested
        </div>
        <div class="acts">
          <button class="big${isGoing ? ' on' : ''}" style="--c:${concert.color}"
                  data-a="going" data-k="${number}">${isGoing ? 'You’re going ✓' : 'I’m Going'}</button>
          <button class="sm" data-a="meetup" data-k="${number}">Meetup</button>
        </div>
      </div>
    </div>`;
}

/** A month grid with the concert days highlighted. yearMonth looks like "2026-12". */
function calendar(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number);
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  let cells = WEEKDAYS.map((day) => `<b>${day}</b>`).join('') + '<i></i>'.repeat(firstWeekday);
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${yearMonth}-${String(day).padStart(2, '0')}`;
    const concert = CONCERTS.find((c) => c.date === date);
    cells += concert
      ? `<div class="cd has" style="--c:${concert.color}">${day}<span>${esc(concert.artist)}</span></div>`
      : `<div class="cd">${day}</div>`;
  }
  return `<div class="cal" role="img" aria-label="Calendar">${cells}</div>`;
}

export function concertsView() {
  const months = [...new Set(CONCERTS.map((c) => c.date.slice(0, 7)))];
  const selected = store.get('mo', 'All');
  const view = store.get('cv', 'list');
  const visible = CONCERTS.filter((c) => selected === 'All' || c.date.startsWith(selected));
  const calendarMonth = selected !== 'All' ? selected : months[0];

  const monthChips = ['All', ...months].map((m) => `
    <button class="chip${m === selected ? ' on' : ''}" data-a="mo" data-m="${m}">
      ${m === 'All' ? 'All dates' : monthLabel(m)}
    </button>`).join('');

  return shell('concerts', `
    <div class="hd">
      <h1>Concerts &amp; Events</h1>
      <div class="seg view-switch">
        <button class="${view === 'list' ? 'on' : ''}" data-a="cv" data-v="list">List</button>
        <button class="${view === 'cal' ? 'on' : ''}" data-a="cv" data-v="cal">Calendar</button>
      </div>
    </div>
    <div class="chips">${monthChips}</div>
    <div class="mu mb">● Davao City, PH · within 1000 km</div>
    ${view === 'cal' ? calendar(calendarMonth) : ''}
    ${visible.map(concertCard).join('') || '<p class="mu">No events this month.</p>'}`);
}

export const actions = {
  mo: (data) => { store.set('mo', data.m); rerender(); },
  cv: (data) => { store.set('cv', data.v); rerender(); },

  going: (data) => {
    const going = store.get('going', []);
    const number = Number(data.k);
    const wasGoing = going.includes(number);
    store.set('going', wasGoing ? going.filter((n) => n !== number) : [...going, number]);
    toast(wasGoing ? 'Removed from your events' : 'Added to your events 🎉');
    rerender();
  },

  meetup: (data) => {
    if (blockedWhileOffline()) return;
    const concert = CONCERTS[Number(data.k)];
    const hub = getHub();
    const joined = store.get('joined', []);
    if (!joined.includes(hub)) store.set('joined', [...joined, hub]);
    addPost(
      `Meetup: ${concert.artist} – ${concert.title}`,
      `Anyone going to ${concert.venue} on ${formatDate(concert.date)}? Let’s meet up!`,
      true
    );
    toast(`Meetup posted on the ${hub || DEFAULT_HUB} Bulletin Board`);
  }
};
