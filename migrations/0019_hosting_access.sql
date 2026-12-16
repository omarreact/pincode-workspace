-- Who may use the Hosting (cPanel) pages. Super Admins always can; everyone else needs a row here.
create table if not exists hosting_access (
  user_id text primary key,
  level text not null default 'view' check (level in ('view','manage')),
  granted_by text not null default '',
  granted_at timestamptz not null default now()
);
