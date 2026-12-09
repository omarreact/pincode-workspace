alter table files add column if not exists sha256 text not null default '';
alter table files add column if not exists storage_key text not null default '';
alter table files add column if not exists storage_driver text not null default 'database';

alter table file_versions add column if not exists sha256 text not null default '';
alter table file_versions add column if not exists storage_key text not null default '';
alter table file_versions add column if not exists storage_driver text not null default 'database';

alter table backup_records add column if not exists location text not null default 'database';
alter table backup_records add column if not exists archive_path text not null default '';
alter table backup_records add column if not exists checksum text not null default '';
alter table backup_records add column if not exists status text not null default 'complete';
alter table backup_records add column if not exists kind text not null default 'logical';

create table if not exists password_resets (
  id text primary key,
  user_id text not null,
  token_hash text not null,
  created_by text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_resets_user_idx on password_resets (user_id);

-- Project channels stay with the people assigned to that project.
update channels set is_private = true where project_id is not null;

delete from channel_members cm
using channels c
where cm.channel_id = c.id
  and c.project_id is not null
  and not exists (
    select 1 from project_members pm
    where pm.project_id = c.project_id and pm.user_id = cm.user_id
  )
  and not exists (
    select 1 from members m
    where m.user_id = cm.user_id and m.role in ('super_admin', 'admin')
  );
