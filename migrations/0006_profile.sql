-- Personal profile fields. Each person can read and edit only their own row.
alter table members add column if not exists phone text not null default '';
alter table members add column if not exists location text not null default '';
alter table members add column if not exists timezone text not null default '';
alter table members add column if not exists bio text not null default '';
alter table members add column if not exists avatar_url text;
