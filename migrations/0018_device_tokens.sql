-- Push tokens from the native Android app (Firebase Cloud Messaging), one row per device.
create table if not exists device_tokens (
  token text primary key,
  user_id text not null,
  platform text not null default 'android',
  device_name text not null default '',
  app_version text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists device_tokens_user_idx on device_tokens (user_id);
