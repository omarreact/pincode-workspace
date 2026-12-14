-- Deleted projects, tasks and chats are kept here for 30 days so they can be restored.
create table if not exists trash (
  id text primary key,
  kind text not null,
  ref_id text not null,
  label text not null default '',
  deleted_by text not null default '',
  deleted_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  payload jsonb not null default '{}'::jsonb
);
create index if not exists trash_expires_idx on trash (expires_at);
