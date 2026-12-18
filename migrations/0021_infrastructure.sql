-- Infrastructure area (merged from the admin Control Center).
-- One row per project with the hosting resources it uses. The project itself stays in `projects`,
-- so Team and Infrastructure share one project list.
create table if not exists project_infra (
  project_id text primary key references projects (id) on delete cascade,
  site_type text not null default '',
  hosting text not null default 'vercel' check (hosting in ('vercel', 'external', 'hybrid')),
  vercel_project_id text not null default '',
  vercel_project_name text not null default '',
  domain text not null default '',
  cpanel_account text not null default '',
  cpanel_docroot text not null default '',
  cms_origin text not null default '',
  registry_status text not null default '',
  registry_stage text not null default '',
  registry_next text not null default '',
  registry_key text not null default '',
  updated_by text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists project_infra_vercel_idx on project_infra (vercel_project_id);
create unique index if not exists project_infra_registry_key_idx on project_infra (registry_key) where registry_key <> '';

-- Switches for the Infrastructure area. A single row, like workspace_settings.
-- The redirect from the old admin address stays off until the owner turns it on.
create table if not exists infra_settings (
  id integer primary key,
  admin_redirect_enabled boolean not null default false,
  updated_by text not null default '',
  updated_at timestamptz not null default now(),
  constraint infra_settings_singleton check (id = 1)
);

insert into infra_settings (id) values (1) on conflict (id) do nothing;
