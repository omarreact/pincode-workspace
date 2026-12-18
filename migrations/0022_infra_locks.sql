-- Short-lived named locks for infrastructure actions (e.g. one cPanel full
-- backup request per hour). Replaces the admin app's Redis SET NX EX lock.
create table if not exists infra_locks (
  key text primary key,
  holder text not null,
  expires_at timestamptz not null
);
