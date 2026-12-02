create table if not exists messages (
  id          bigint generated always as identity primary key,
  hub         text        not null check (char_length(hub) between 1 and 60),
  username    text        not null check (char_length(username) between 1 and 24),
  text        text        not null check (char_length(text) between 1 and 300),
  created_at  timestamptz not null default now()
);

create table if not exists posts (
  id          uuid        primary key default gen_random_uuid(),
  hub         text        not null check (char_length(hub) between 1 and 60),
  username    text        not null check (char_length(username) between 1 and 24),
  title       text        not null check (char_length(title) between 1 and 60),
  body        text        not null check (char_length(body) between 1 and 400),
  votes       int         not null default 0 check (votes = 0 or votes > 0),
  client_id   text        not null,                 -- secret per-device id, used only to allow deleting your own posts
  created_at  timestamptz not null default now()
);

create index if not exists messages_hub_time on messages (hub, created_at desc);
create index if not exists posts_hub_time    on posts    (hub, created_at desc);

alter table messages enable row level security;
alter table posts    enable row level security;

-- messages: anyone can read + add
create policy "read messages" on messages for select to anon using (true);
create policy "add messages"  on messages for insert to anon with check (true);

-- posts: anyone can add (new posts must start at 0 votes). Reading happens through
-- the view below so client_id is never exposed.
create policy "add posts" on posts for insert to anon with check (votes = 0);

create or replace view posts_public as
  select id, hub, username, title, body, votes, created_at from posts;
grant select on posts_public to anon;

-- upvote (+1)
create or replace function vote_post(pid uuid) returns void
language sql security definer set search_path = public as
$$ update posts set votes = votes + 1 where id = pid; $$;

-- delete your own post (must know the secret client_id it was created with)
create or replace function delete_post(pid uuid, cid text) returns void
language sql security definer set search_path = public as
$$ delete from posts where id = pid and client_id = cid; $$;

revoke all on function vote_post(uuid)         from public;
revoke all on function delete_post(uuid, text) from public;
grant execute on function vote_post(uuid)         to anon;
grant execute on function delete_post(uuid, text) to anon;
