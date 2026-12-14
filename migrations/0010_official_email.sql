-- Official company address (name@pincodeit.com) created when a member is approved.
-- status: none | awaiting_verification | active
alter table members add column if not exists official_email text;
alter table members add column if not exists official_status text not null default 'none';
create unique index if not exists members_official_email_uq on members (lower(official_email)) where official_email is not null;
