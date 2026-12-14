-- Video meetings: rooms, who is in them right now, invites (ringing) and WebRTC signaling.
-- Audio/video travels peer to peer; only short connection-setup messages touch the server.
create table if not exists meetings (
  id text primary key,
  title text not null default 'Meeting',
  host_id text not null,
  channel_id text,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists meetings_created_idx on meetings (created_at desc);

create table if not exists meeting_peers (
  meeting_id text not null references meetings (id) on delete cascade,
  user_id text not null,
  name text not null,
  last_seen timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

create table if not exists meeting_invites (
  meeting_id text not null references meetings (id) on delete cascade,
  user_id text not null,
  from_name text not null default '',
  created_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);
create index if not exists meeting_invites_user_idx on meeting_invites (user_id, created_at);

create table if not exists meeting_signals (
  id bigserial primary key,
  meeting_id text not null references meetings (id) on delete cascade,
  from_user text not null,
  to_user text not null,
  kind text not null,
  payload text not null,
  created_at timestamptz not null default now()
);
create index if not exists meeting_signals_to_idx on meeting_signals (to_user, id);
