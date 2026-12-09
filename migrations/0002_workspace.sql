create table if not exists workspace_settings (
  id integer primary key,
  name text not null default 'PINCODE IT',
  github_token text,
  github_webhook_secret text,
  storage_quota_bytes bigint not null default 5368709120,
  backup_retention integer not null default 14,
  created_at timestamptz not null default now(),
  constraint workspace_singleton check (id = 1)
);

insert into workspace_settings (id, name)
values (1, 'PINCODE IT')
on conflict (id) do nothing;

create table if not exists members (
  user_id text primary key references "user" (id) on delete cascade,
  name text not null,
  email text not null,
  job_title text not null default '',
  department text not null default 'General',
  role text not null default 'viewer',
  status text not null default 'pending',
  avatar_color text not null default 'cyan',
  notify_tasks boolean not null default true,
  notify_mentions boolean not null default true,
  notify_files boolean not null default true,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists members_email_idx on members (lower(email));
create index if not exists members_status_idx on members (status);

create table if not exists invites (
  id text primary key,
  email text not null,
  role text not null,
  name text not null default '',
  invited_by text not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create index if not exists invites_email_idx on invites (lower(email));

create table if not exists projects (
  id text primary key,
  code text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default 'folder',
  color text not null default 'cyan',
  owner_id text not null,
  status text not null default 'planning',
  priority text not null default 'medium',
  category text not null default 'Web',
  start_date date,
  target_date date,
  technologies text not null default '',
  github_repo text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_status_idx on projects (status);

create table if not exists project_members (
  project_id text not null references projects (id) on delete cascade,
  user_id text not null references members (user_id) on delete cascade,
  member_role text not null default 'member',
  primary key (project_id, user_id)
);

create table if not exists project_templates (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null default 'Web',
  technologies text not null default '',
  icon text not null default 'folder',
  color text not null default 'cyan',
  task_outline text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

create table if not exists milestones (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date date,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists milestones_project_idx on milestones (project_id);

create table if not exists tasks (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  parent_id text references tasks (id) on delete cascade,
  title text not null,
  description text not null default '',
  kind text not null default 'task',
  status text not null default 'backlog',
  priority text not null default 'medium',
  assignee_id text,
  creator_id text not null,
  start_date date,
  due_date date,
  estimate_minutes integer not null default 0,
  actual_minutes integer not null default 0,
  tags text not null default '',
  recur text not null default '',
  github_ref text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_project_idx on tasks (project_id);
create index if not exists tasks_assignee_idx on tasks (assignee_id);
create index if not exists tasks_status_idx on tasks (status);
create index if not exists tasks_parent_idx on tasks (parent_id);
create index if not exists tasks_due_idx on tasks (due_date);

create table if not exists task_collaborators (
  task_id text not null references tasks (id) on delete cascade,
  user_id text not null,
  primary key (task_id, user_id)
);

create table if not exists task_comments (
  id text primary key,
  task_id text not null references tasks (id) on delete cascade,
  user_id text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists task_comments_task_idx on task_comments (task_id);

create table if not exists task_dependencies (
  task_id text not null references tasks (id) on delete cascade,
  depends_on_id text not null references tasks (id) on delete cascade,
  primary key (task_id, depends_on_id)
);

create table if not exists task_activity (
  id text primary key,
  task_id text not null references tasks (id) on delete cascade,
  user_id text not null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists task_activity_task_idx on task_activity (task_id);

create table if not exists channels (
  id text primary key,
  name text not null,
  kind text not null default 'channel',
  project_id text references projects (id) on delete cascade,
  description text not null default '',
  is_private boolean not null default false,
  is_sample boolean not null default false,
  created_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists channels_project_idx on channels (project_id);

create table if not exists channel_members (
  channel_id text not null references channels (id) on delete cascade,
  user_id text not null,
  last_read_at timestamptz,
  primary key (channel_id, user_id)
);

create table if not exists messages (
  id text primary key,
  channel_id text not null references channels (id) on delete cascade,
  user_id text not null,
  body text not null,
  reply_to_id text,
  file_id text,
  pinned boolean not null default false,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists messages_channel_idx on messages (channel_id, created_at);

create table if not exists message_reactions (
  message_id text not null references messages (id) on delete cascade,
  user_id text not null,
  emoji text not null,
  primary key (message_id, user_id, emoji)
);

create table if not exists typing (
  channel_id text not null,
  user_id text not null,
  updated_at timestamptz not null default now(),
  primary key (channel_id, user_id)
);

create table if not exists folders (
  id text primary key,
  parent_id text references folders (id) on delete cascade,
  name text not null,
  project_id text,
  owner_id text not null,
  trashed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists folders_parent_idx on folders (parent_id);

create table if not exists files (
  id text primary key,
  folder_id text references folders (id) on delete set null,
  project_id text,
  name text not null,
  mime text not null,
  size_bytes integer not null,
  content text not null default '',
  owner_id text not null,
  starred boolean not null default false,
  version integer not null default 1,
  trashed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists files_folder_idx on files (folder_id);
create index if not exists files_owner_idx on files (owner_id);
create index if not exists files_project_idx on files (project_id);

create table if not exists file_versions (
  id text primary key,
  file_id text not null references files (id) on delete cascade,
  version integer not null,
  name text not null,
  mime text not null,
  size_bytes integer not null,
  content text not null,
  user_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists file_shares (
  id text primary key,
  file_id text not null references files (id) on delete cascade,
  token text not null unique,
  created_by text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists file_grants (
  file_id text not null references files (id) on delete cascade,
  user_id text not null,
  granted_by text not null,
  created_at timestamptz not null default now(),
  primary key (file_id, user_id)
);

create table if not exists task_files (
  task_id text not null references tasks (id) on delete cascade,
  file_id text not null references files (id) on delete cascade,
  primary key (task_id, file_id)
);

create table if not exists file_activity (
  id text primary key,
  file_id text,
  user_id text not null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists file_activity_created_idx on file_activity (created_at);

create table if not exists documents (
  id text primary key,
  project_id text references projects (id) on delete cascade,
  parent_id text references documents (id) on delete cascade,
  title text not null,
  category text not null default 'documentation',
  body text not null default '',
  owner_id text not null,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_project_idx on documents (project_id);
create index if not exists documents_category_idx on documents (category);

create table if not exists document_revisions (
  id text primary key,
  document_id text not null references documents (id) on delete cascade,
  body text not null,
  title text not null,
  user_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists time_entries (
  id text primary key,
  user_id text not null,
  project_id text,
  task_id text,
  note text not null default '',
  started_at timestamptz not null,
  ended_at timestamptz,
  minutes integer not null default 0,
  running boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists time_user_idx on time_entries (user_id, started_at);

create table if not exists notifications (
  id text primary key,
  user_id text not null,
  kind text not null,
  title text not null,
  body text not null default '',
  href text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on notifications (user_id, created_at);

create table if not exists activity (
  id text primary key,
  user_id text not null,
  action text not null,
  entity text not null,
  entity_id text not null default '',
  detail text not null default '',
  project_id text,
  created_at timestamptz not null default now()
);

create index if not exists activity_created_idx on activity (created_at);

create table if not exists audit_logs (
  id text primary key,
  user_id text not null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists audit_created_idx on audit_logs (created_at);

create table if not exists backup_records (
  id text primary key,
  created_by text not null,
  note text not null default '',
  size_bytes integer not null default 0,
  payload text not null,
  created_at timestamptz not null default now()
);

create table if not exists github_events (
  id text primary key,
  event text not null,
  repo text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now()
);
