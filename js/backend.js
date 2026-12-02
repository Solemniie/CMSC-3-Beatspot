/* Tiny client for a Supabase database (shared chat + bulletin board).
   Tech: plain fetch() against Supabase's REST API. No SDK, no framework.
   If BACKEND in config.js is empty, Backend.enabled() is false (local-only mode). */

const encode = encodeURIComponent;

async function call(path, options = {}) {
  const response = await fetch(`${BACKEND.url.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: BACKEND.key,
      Authorization: `Bearer ${BACKEND.key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.status === 204 ? null : response.json().catch(() => null);
}

const send = (path, body) =>
  call(path, { method: 'POST', body: JSON.stringify(body), headers: { Prefer: 'return=minimal' } });

export const Backend = {
  enabled: () => Boolean(BACKEND.url && BACKEND.key),

  /** Newest 50 messages of a hub, oldest first. */
  messages: (hub) =>
    call(`messages?hub=eq.${encode(hub)}&select=username,text,created_at&order=created_at.desc&limit=50`)
      .then((rows) => (rows || []).reverse()),

  sendMessage: (hub, username, text) => send('messages', { hub, username, text }),

  /** Posts are read through a view that hides each owner's secret client_id. */
  posts: (hub) =>
    call(`posts_public?hub=eq.${encode(hub)}&select=id,username,title,body,votes,created_at&order=created_at.desc&limit=50`),

  addPost: (post) => send('posts', post),
  vote: (id) => send('rpc/vote_post', { pid: id }),
  deletePost: (id, clientId) => send('rpc/delete_post', { pid: id, cid: clientId })
};
