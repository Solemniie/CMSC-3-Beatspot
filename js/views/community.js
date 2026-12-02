/* Community hubs: live chat + bulletin board.
   Local mode (no backend): saved in this browser, with demo bot replies.
   Server mode (config.js filled in): shared through backend.js, refreshed every 4 s.
   Saved message shape is { u: user, t: text, ts: time } and post shape is
   { id, u, title, t, ts, v: votes, mine } (kept so older saved data keeps working). */
import { $, esc, timeAgo, uuid, isOnline, toast } from '../utils.js';
import { store, getProfile, getHub } from '../store.js';
import { HUBS, HUB_NAMES, DEFAULT_HUB, BOT_NAMES, BOT_REPLIES } from '../data.js';
import { Backend } from '../backend.js';
import { tracks } from '../songs.js';
import * as player from '../player.js';
import { shell } from '../components.js';
import { modal } from '../ui.js';
import { rerender } from '../rerender.js';

const PAGE_LOADED = Date.now();
const minutesAgo = (n) => PAGE_LOADED - n * 60000;
const serverCache = { messages: {}, board: {} };       // last data fetched from the server
const clientId = store.get('cid') || (() => { const id = uuid(); store.set('cid', id); return id; })();
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Community features need a connection. Returns true (and says so) when offline. */
export function blockedWhileOffline() {
  if (isOnline()) return false;
  toast('You’re offline – community features are paused');
  return true;
}
const serverFailed = () => toast('Couldn’t reach the server – try again');

/* ---------- HTML pieces ---------- */
const messageHtml = (message) => `
  <div class="msg">
    <div class="av chat-av">${esc(message.u[0].toUpperCase())}</div>
    <div>
      <b>${esc(message.u)}</b><time>${timeAgo(message.ts)}</time>
      <div>${esc(message.t)}</div>
    </div>
  </div>`;

function messagesHtml(hub) {
  if (Backend.enabled()) {
    const list = serverCache.messages[hub];
    if (!list) return `<p class="mu">${isOnline() ? 'Loading…' : 'Offline – messages unavailable'}</p>`;
    return list.length ? list.map(messageHtml).join('') : '<p class="mu">No messages yet – say hi!</p>';
  }
  const seeds = HUBS[hub].messages.map((m) => ({ u: m.user, t: m.text, ts: minutesAgo(m.minutesAgo) }));
  const saved = store.get('chat', {})[hub] || [];
  return [...seeds, ...saved].map(messageHtml).join('');
}

function postHtml(post, { pinned, upvoted, bump }) {
  const votes = post.v + (upvoted && bump ? 1 : 0);
  const deleteButton = post.mine
    ? `<button class="ib" data-a="delpost" data-id="${post.id}" aria-label="Delete post">✕</button>` : '';
  return `
    <div class="card post">
      <button class="vote${upvoted ? ' on' : ''}" data-a="vote" data-id="${post.id}" aria-label="Upvote">
        ▲<b>${votes}</b>
      </button>
      <div class="post-body">
        <b>${pinned ? '📌 ' : ''}${esc(post.title)}</b>
        <p>${esc(post.t)}</p>
        <span class="mu">${esc(post.u)} · ${timeAgo(post.ts)}</span>
      </div>
      ${deleteButton}
    </div>`;
}

function boardHtml(hub) {
  const votedIds = store.get('voted', []);
  const myPostIds = store.get('myposts', []);
  const useServer = Backend.enabled();

  const userPosts = useServer
    ? (serverCache.board[hub] || []).map((row) => ({
        id: row.id, u: row.username, title: row.title, t: row.body,
        ts: Date.parse(row.created_at), v: row.votes, mine: myPostIds.includes(row.id)
      }))
    : (store.get('board', {})[hub] || []).slice().reverse();

  const seedPosts = HUBS[hub].posts.map((p) => ({
    id: p.id, u: p.user, title: p.title, t: p.text, ts: minutesAgo(p.hoursAgo * 60), v: p.votes
  }));

  const render = (post, pinned) => postHtml(post, {
    pinned,
    upvoted: votedIds.includes(post.id),
    bump: !useServer || pinned          // server votes already include yours; local ones don't
  });
  return userPosts.map((p) => render(p, false)).join('') + seedPosts.map((p) => render(p, true)).join('');
}

/* ---------- the page ---------- */
export function communityView() {
  const current = getHub();
  const hub = HUBS[current] || HUBS[DEFAULT_HUB];
  const joinedHubs = store.get('joined', [DEFAULT_HUB]);
  const isJoined = joinedHubs.includes(current);
  const tab = store.get('htab', 'chat');
  const canTalk = isJoined && isOnline();

  let status = 'Local demo · only you see your messages';
  if (Backend.enabled()) status = isOnline() ? '<span class="live">● Live – shared with everyone</span>' : '○ Offline';

  let placeholder = `Message ${esc(current)}…`;
  if (!isOnline()) placeholder = 'Offline – chat unavailable';
  else if (!isJoined) placeholder = 'Join this hub to chat';

  const chatPanel = `
    <div class="chat">
      <div class="msgs" id="msgs" role="log" aria-live="polite">${messagesHtml(current)}</div>
      <div class="inp">
        <input id="ci" aria-label="Message" maxlength="300"
               ${canTalk ? '' : 'disabled'} placeholder="${placeholder}">
        <button data-a="note" title="Share now playing" aria-label="Share now playing">♫</button>
        <button class="go" data-a="send" aria-label="Send">➜</button>
      </div>
    </div>`;

  const boardPanel = `
    <div class="spread board-head">
      <span class="mu">Bulletin Board</span>
      <button class="chip on" data-a="newpost"${canTalk ? '' : ' disabled'}>＋ New post</button>
    </div>
    <div id="board">${boardHtml(current)}</div>`;

  const hubButtons = HUB_NAMES.map((name) => `
    <button class="chip${name === current ? ' on' : ''}" data-a="hub" data-n="${esc(name)}">
      ${esc(name)}${joinedHubs.includes(name) ? ' ★' : ''}
    </button>`).join('');

  return shell('community', `
    <div class="hd"><h1>Community Hubs</h1></div>
    <div class="chips">${hubButtons}</div>

    <div class="hubh">
      <div class="av hub-av">${esc(current[0])}</div>
      <div class="grow"><b>${esc(current)}</b><div class="mu">${hub.members} members · ${status}</div></div>
      <button class="chip${isJoined ? ' on' : ''}" data-a="join"${isOnline() ? '' : ' disabled'}>
        ${isJoined ? 'Joined ✓' : 'Join'}
      </button>
    </div>

    <div class="tabs">
      <button class="tab${tab === 'chat' ? ' on' : ''}" data-a="htab" data-t="chat"># Live Chat</button>
      <button class="tab${tab === 'board' ? ' on' : ''}" data-a="htab" data-t="board">📌 Bulletin Board</button>
    </div>
    ${tab === 'chat' ? chatPanel : boardPanel}`);
}

/* ---------- sending + posting ---------- */
export function sendMessage() {
  const input = $('#ci');
  if (!input || input.disabled || !input.value.trim() || blockedWhileOffline()) return;

  const hub = getHub();
  const text = input.value.trim().slice(0, 300);
  input.value = '';

  if (Backend.enabled()) {
    Backend.sendMessage(hub, getProfile().name, text)
      .then(() => syncCommunity(true)).catch(serverFailed);
    return;
  }

  const addLocal = (message) => {
    const all = store.get('chat', {});
    all[hub] = [...(all[hub] || []), message].slice(-100);
    store.set('chat', all);
    const box = $('#msgs');
    if (getHub() === hub && box) {
      box.insertAdjacentHTML('beforeend', messageHtml(message));
      box.scrollTop = box.scrollHeight;
    }
  };
  addLocal({ u: getProfile().name, t: text, ts: Date.now() });
  setTimeout(() => addLocal({ u: pick(BOT_NAMES), t: pick(BOT_REPLIES), ts: Date.now() }), 1600);   // demo bots
}

export function addPost(title, text, quiet = false) {
  const hub = getHub();
  const name = getProfile().name;
  store.set('htab', 'board');

  if (Backend.enabled()) {
    const id = uuid();
    Backend.addPost({ id, hub, username: name, title: title.slice(0, 60), body: text.slice(0, 400), client_id: clientId })
      .then(() => {
        store.set('myposts', [...store.get('myposts', []), id]);
        if (!quiet) toast('Posted!');
        return syncCommunity(true);
      }).catch(serverFailed);
    return;
  }

  const board = store.get('board', {});
  (board[hub] ||= []).push({ id: `u${Date.now()}`, u: name, title, t: text, ts: Date.now(), v: 0, mine: true });
  store.set('board', board);
  if (!quiet) toast('Posted!');
  if (location.hash === '#/community') rerender();
}

/* ---------- keeping the server data fresh ---------- */
async function syncCommunity(force = false) {
  if (!Backend.enabled() || !isOnline() || location.hash !== '#/community') return;
  const hub = getHub();
  try {
    if (store.get('htab', 'chat') === 'chat') {
      const rows = await Backend.messages(hub);
      const list = rows.map((r) => ({ u: r.username, t: r.text, ts: Date.parse(r.created_at) }));
      if (!force && JSON.stringify(list) === JSON.stringify(serverCache.messages[hub])) return;
      serverCache.messages[hub] = list;
      const box = $('#msgs');
      if (box && getHub() === hub) {
        const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
        box.innerHTML = messagesHtml(hub);
        if (wasAtBottom || force) box.scrollTop = box.scrollHeight;
      }
    } else {
      serverCache.board[hub] = (await Backend.posts(hub)) || [];
      const board = $('#board');
      if (board && getHub() === hub) board.innerHTML = boardHtml(hub);
    }
  } catch (error) {
    if (force) serverFailed();
  }
}

let pollTimer = null;
export const stopSync = () => clearInterval(pollTimer);
export function startSync() {
  stopSync();
  if (!Backend.enabled()) return;
  syncCommunity();
  pollTimer = setInterval(() => { if (!document.hidden) syncCommunity(); }, 4000);
}

/* ---------- buttons ---------- */
export const actions = {
  hub: (data) => { store.set('hub', data.n); rerender(); },

  join: () => {
    if (blockedWhileOffline()) return;
    const hub = getHub();
    const joined = store.get('joined', [DEFAULT_HUB]);
    store.set('joined', joined.includes(hub) ? joined.filter((h) => h !== hub) : [...joined, hub]);
    rerender();
  },

  joinhero: () => {
    const joined = store.get('joined', [DEFAULT_HUB]);
    if (isOnline() && !joined.includes(DEFAULT_HUB)) store.set('joined', [...joined, DEFAULT_HUB]);
    store.set('hub', DEFAULT_HUB);
    store.set('htab', 'chat');
    location.hash = '#/community';
  },

  htab: (data) => { store.set('htab', data.t); rerender(); },
  send: sendMessage,

  note: () => {
    const input = $('#ci');
    if (!input || input.disabled) return;
    const song = tracks[player.state.index];
    input.value = `🎧 Now playing: ${song.t} by ${song.a}`;
    sendMessage();
  },

  newpost: () => {
    if (blockedWhileOffline()) return;
    modal('New post', `
      <input name="t" required maxlength="60" placeholder="Title" autofocus>
      <textarea name="b" required maxlength="400" rows="4" placeholder="What’s on your mind?"></textarea>`,
    (form) => addPost(form.get('t').trim(), form.get('b').trim()));
  },

  vote: (data) => {
    if (blockedWhileOffline()) return;
    const voted = store.get('voted', []);
    const alreadyVoted = voted.includes(data.id);
    const isSeedPost = /^s\d/.test(data.id);                     // pinned demo posts are local-only
    const useServer = Backend.enabled() && !isSeedPost;

    if (useServer && alreadyVoted) return toast('You already upvoted this');
    store.set('voted', alreadyVoted ? voted.filter((id) => id !== data.id) : [...voted, data.id]);
    if (useServer) Backend.vote(data.id).then(() => syncCommunity(true)).catch(serverFailed);
    else rerender();
  },

  delpost: (data) => {
    if (blockedWhileOffline()) return;
    if (Backend.enabled()) {
      Backend.deletePost(data.id, clientId).then(() => {
        store.set('myposts', store.get('myposts', []).filter((id) => id !== data.id));
        return syncCommunity(true);
      }).catch(serverFailed);
      return;
    }
    const hub = getHub();
    const board = store.get('board', {});
    board[hub] = (board[hub] || []).filter((post) => post.id !== data.id);
    store.set('board', board);
    rerender();
  }
};
