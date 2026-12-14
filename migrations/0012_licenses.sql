-- Software licenses and subscriptions the team owns (admin-only register).
create table if not exists licenses (
  id text primary key,
  vendor text not null,
  product text not null,
  plan text not null default '',
  seats integer,
  order_ref text not null default '',
  starts_on date,
  ends_on date,
  cost_usd numeric(12,2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now()
);

insert into licenses (id, vendor, product, plan, seats, order_ref, starts_on, ends_on, cost_usd, notes)
values (
  'lic_syncfusion_w784247', 'Syncfusion', 'Essential Studio UI Edition (Binary)', 'VSDE team license, 6-month subscription',
  5, 'W784247', '2026-12-08', '2027-06-08', 0,
  'UI components only (grid, charts, scheduler, editors, viewers); no storage or hosting. Listed price $9,995.00, 100% discount via VSDE-ESUI-OFFER.'
)
on conflict (id) do nothing;
