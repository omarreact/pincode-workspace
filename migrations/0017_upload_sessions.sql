-- Upload sessions live in the database so any server instance can take any chunk.
-- This is what keeps chunked uploads working on serverless hosting, and lets chunks arrive in parallel.
create table if not exists upload_sessions (
  id text primary key,
  user_id text not null,
  name text not null,
  mime text not null default 'application/octet-stream',
  size_bytes bigint not null,
  folder_id text,
  project_id text,
  task_id text,
  replace_id text,
  category text not null default 'files',
  temp_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists upload_sessions_created_idx on upload_sessions (created_at);

create table if not exists upload_chunks (
  upload_id text not null references upload_sessions (id) on delete cascade,
  offset_bytes bigint not null,
  length_bytes int not null,
  data bytea,
  primary key (upload_id, offset_bytes)
);
