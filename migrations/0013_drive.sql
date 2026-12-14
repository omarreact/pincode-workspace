-- Each member can link their OWN Google Drive. Only a refresh token (encrypted by the app)
-- is stored; files go into a folder the app creates in that person's Drive (drive.file scope).
create table if not exists drive_accounts (
  user_id text primary key,
  google_email text not null default '',
  refresh_token_enc text not null,
  connected_at timestamptz not null default now()
);
