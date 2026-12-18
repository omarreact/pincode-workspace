-- Personal access tokens for the external dashboard (the plain HTML/JS page on cPanel).
-- Only a SHA-256 hash of the token is stored. A token can be read-only or read and write,
-- expires, and can be revoked at any time.
create table if not exists dashboard_tokens (
  id text primary key,
  user_id text not null,
  name text not null default '',
  token_hash text not null unique,
  scope text not null default 'read' check (scope in ('read','write')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists dashboard_tokens_user_idx on dashboard_tokens (user_id);
