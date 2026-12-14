-- Provider keys saved from the admin Integrations page. Values are encrypted by the app
-- (AES-256-GCM) before they are stored and are never sent back to the browser.
create table if not exists integrations (
  provider text not null,
  key_name text not null,
  value_enc text not null,
  updated_by text not null default '',
  updated_at timestamptz not null default now(),
  primary key (provider, key_name)
);
