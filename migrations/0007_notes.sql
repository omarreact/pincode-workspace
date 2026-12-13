-- Personal notepad. Each note belongs to exactly one person and is only ever
-- read or written with that person's verified user id.
create table if not exists notes (
  id text primary key,
  user_id text not null,
  title text not null default '',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_user_idx on notes (user_id, updated_at desc);
