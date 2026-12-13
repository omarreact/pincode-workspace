-- Same-network file share: presence + WebRTC signaling. Files themselves never
-- touch the server; only short-lived connection setup messages do.
create table if not exists nearby_peers (
  user_id text primary key,
  room text not null,
  name text not null,
  last_seen timestamptz not null default now()
);
create index if not exists nearby_peers_room_idx on nearby_peers (room, last_seen);

create table if not exists nearby_signals (
  id bigserial primary key,
  room text not null,
  from_user text not null,
  to_user text not null,
  kind text not null,
  payload text not null,
  created_at timestamptz not null default now()
);
create index if not exists nearby_signals_to_idx on nearby_signals (to_user, id);
